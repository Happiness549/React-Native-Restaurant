
import { Request, Response } from "express";
import mongoose, { Types } from "mongoose";
import Cart from "../models/Cart.js";
import MenuItem from "../models/MenuItems.js";

export const addToCart = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;

    if (!userId) {
      res.status(401).json({message: "Authentication required",
      });
      return;
    }

    const {
      menuItem: menuItemId,
      quantity = 1,
      selectedCustomizations = [],
    } = req.body;

    // Validate menu item ID
    if (
      typeof menuItemId !== "string" ||
      !mongoose.Types.ObjectId.isValid(menuItemId)
    ) {
      res.status(400).json({message: "A valid menu item ID is required",
      });
      return;
    }

    // Validate quantity
    if (!Number.isInteger(quantity) || quantity < 1) {
      res.status(400).json({message: "Quantity must be a positive whole number",
      });
      return;
    }

    // Validate customization structure
    if (!Array.isArray(selectedCustomizations)) {
      res.status(400).json({message: "Invalid customization selections",
      });
      return;
    }

    // Find available menu item
    const menuItem = await MenuItem.findOne({
      _id: menuItemId,
      isAvailable: true,
    });

    if (!menuItem) {
      res.status(404).json({message: "Menu item not found or unavailable",
      });
      return;
    }

    // Access customization subdocument IDs
    const groups = menuItem.customizations as unknown as Array<{
      _id: Types.ObjectId;
      name: string;
      selectionType: "single" | "multiple";
      minSelections: number;
      maxSelections: number;
      options: Array<{
        _id: Types.ObjectId;
        name: string;
        isAvailable: boolean;
      }>;
    }>;

    // Validate selected customization groups
    const selectedGroupIds = new Set<string>();

    for (const selection of selectedCustomizations) {
      if (
        typeof selection.groupId !== "string" ||
        !mongoose.Types.ObjectId.isValid(selection.groupId) ||
        !Array.isArray(selection.optionIds)
      ) {
        res.status(400).json({message: "Invalid customization selection",
        });
        return;
      }

      if (selectedGroupIds.has(selection.groupId)) {
        res.status(400).json({message: "A customization group cannot be selected twice",
        });
        return;
      }

      selectedGroupIds.add(selection.groupId);

      const group = groups.find(
        (group) => group._id.toString() === selection.groupId
      );

      if (!group) {
        res.status(400).json({
          message: "Customization group does not belong to this menu item",
        });
        return;
      }

      const optionIds = selection.optionIds as unknown[];

      if (
        optionIds.some(
          (id) =>
            typeof id !== "string" ||
            !mongoose.Types.ObjectId.isValid(id)
        )
      ) {
        res.status(400).json({
          message: "Invalid customization option ID",
        });
        return;
      }

      const validOptionIds = optionIds as string[];

      if (new Set(validOptionIds).size !== validOptionIds.length) {
        res.status(400).json({
          message: "Duplicate customization options are not allowed",
        });
        return;
      }

      if (
        validOptionIds.length < group.minSelections ||
        validOptionIds.length > group.maxSelections ||
        (group.selectionType === "single" && validOptionIds.length > 1)
      ) {
        res.status(400).json({
          message: `Invalid number of selections for ${group.name}`,
        });
        return;
      }

      for (const optionId of validOptionIds) {
        const option = group.options.find(
          (option) => option._id.toString() === optionId
        );

        if (!option || !option.isAvailable) {
          res.status(400).json({
            message: "One or more selected options are unavailable or invalid",
          });
          return;
        }
      }
    }

    // Check required customization groups
    for (const group of groups) {
      if (
        group.minSelections > 0 &&
        !selectedGroupIds.has(group._id.toString())
      ) {
        res.status(400).json({
          message: `Please select an option for ${group.name}`,
        });
        return;
      }
    }

    // Prepare validated customization selections
    const validatedCustomizations = selectedCustomizations.map(
      (selection: {
        groupId: string;
        optionIds: string[];
      }) => ({
        groupId: new Types.ObjectId(selection.groupId),
        optionIds: selection.optionIds.map(
          (id) => new Types.ObjectId(id)
        ),
      })
    );

    // Find or create the customer's cart
    let cart = await Cart.findOne({ user: userId });

    if (!cart) {
      cart = new Cart({
        user: userId,
        items: [],
      });
    }

    // Compare customization selections
    const normalizeCustomizations = (
      customizations: Array<{
        groupId: Types.ObjectId;
        optionIds: Types.ObjectId[];
      }>
    ) =>
      customizations
        .map((selection) => ({
          groupId: selection.groupId.toString(),
          optionIds: selection.optionIds
            .map((id) => id.toString())
            .sort(),
        }))
        .sort((a, b) => a.groupId.localeCompare(b.groupId));

    const newCustomizations = JSON.stringify(
      normalizeCustomizations(validatedCustomizations)
    );

    // Find an identical menu item and customization combination
    const existingItem = cart.items.find((item) => {
      const sameMenuItem =
        item.menuItem.toString() === menuItemId;

      const sameCustomizations =
        JSON.stringify(
          normalizeCustomizations(item.selectedCustomizations)
        ) === newCustomizations;

      return sameMenuItem && sameCustomizations;
    });

    if (existingItem) {
      existingItem.quantity += quantity;
    } else {
      cart.items.push({
        menuItem: new Types.ObjectId(menuItemId),
        quantity,
        selectedCustomizations: validatedCustomizations,
      });
    }

    await cart.save();

    res.status(200).json({
      message: "Item added to cart successfully",
      cart,
    });
  } catch (error) {
    console.error("Add to cart error:", error);

    res.status(500).json({
      message: "Something went wrong while adding the item to the cart",
    });
  }
};



export const getCart = async (req: Request,res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;

    if (!userId) {
      res.status(401).json({message: "Authentication required",
      });
      return;
    }

    const cart = await Cart.findOne({ user: userId })
      .populate({
        path: "items.menuItem",
        populate: {
          path: "category",
        },
      });

    if (!cart) {
      res.status(200).json({message: "Your cart is empty", cart: null,
      });
      return;
    }

    res.status(200).json({message: "Cart retrieved successfully", cart,
    });
  } catch (error) {
    console.error("Get cart error:", error);

    res.status(500).json({message: "Something went wrong while retrieving your cart",
    });
  }
};



export const updateCartItem = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;
    const { itemId } = req.params;
    const { quantity } = req.body;

    if (!userId) {
      res.status(401).json({message: "Authentication required",
      });
      return;
    }

    // Validate cart item ID
    if (
      typeof itemId !== "string" ||
      !mongoose.Types.ObjectId.isValid(itemId)
    ) {
      res.status(400).json({message: "A valid cart item ID is required",
      });
      return;
    }

    // Validate quantity if provided
    if (
      quantity !== undefined &&
      (!Number.isInteger(quantity) || quantity < 1)
    ) {
      res.status(400).json({message: "Quantity must be a positive whole number",
      });
      return;
    }

    // Find the customer's cart
    const cart = await Cart.findOne({ user: userId });

    if (!cart) {
      res.status(404).json({message: "Cart not found",
      });
      return;
    }

    // Find the specific cart item
    const cartItem = cart.items.find(
      (item) =>(item as typeof item & { _id: Types.ObjectId })
          ._id.toString() === itemId
    );

    if (!cartItem) {
      res.status(404).json({message: "Cart item not found",
      });
      return;
    }

    // Find the menu item
    const menuItem = await MenuItem.findOne({
      _id: cartItem.menuItem,
      isAvailable: true,
    });

    if (!menuItem) {
      res.status(404).json({message: "Menu item is no longer available",
      });
      return;
    }

    // Use new customizations if provided,
    // otherwise keep the existing selections.
    const customizationsProvided =
      Object.prototype.hasOwnProperty.call(
        req.body,
        "selectedCustomizations"
      );

    const selectedCustomizations = customizationsProvided
      ? req.body.selectedCustomizations
      : cartItem.selectedCustomizations.map((selection) => ({
          groupId: selection.groupId.toString(),
          optionIds: selection.optionIds.map((id) =>
            id.toString()
          ),
        }));

    if (!Array.isArray(selectedCustomizations)) {
      res.status(400).json({message: "Invalid customization selections",
      });
      return;
    }

    // Access customization groups
    const groups = menuItem.customizations as unknown as Array<{
      _id: Types.ObjectId;
      name: string;
      selectionType: "single" | "multiple";
      minSelections: number;
      maxSelections: number;
      options: Array<{
        _id: Types.ObjectId;
        name: string;
        isAvailable: boolean;
      }>;
    }>;

    const selectedGroupIds = new Set<string>();

    // Validate customization selections
    for (const selection of selectedCustomizations) {
      if (
        !selection ||
        typeof selection !== "object" ||
        typeof selection.groupId !== "string" ||
        !mongoose.Types.ObjectId.isValid(selection.groupId) ||
        !Array.isArray(selection.optionIds)
      ) {
        res.status(400).json({message: "Invalid customization selection",
        });
        return;
      }

      if (selectedGroupIds.has(selection.groupId)) {
        res.status(400).json({message: "A customization group cannot be selected twice",
        });
        return;
      }

      selectedGroupIds.add(selection.groupId);

      const group = groups.find(
        (group) => group._id.toString() === selection.groupId
      );

      if (!group) {
        res.status(400).json({message: "Customization group does not belong to this menu item",
        });
        return;
      }

      const optionIds = selection.optionIds as unknown[];

      if (
        optionIds.some(
          (id) =>
            typeof id !== "string" ||
            !mongoose.Types.ObjectId.isValid(id)
        )
      ) {
        res.status(400).json({message: "Invalid customization option ID",
        });
        return;
      }

      const validOptionIds = optionIds as string[];

      if (new Set(validOptionIds).size !== validOptionIds.length) {
        res.status(400).json({message: "Duplicate customization options are not allowed",
        });
        return;
      }

      if (
        validOptionIds.length < group.minSelections ||
        validOptionIds.length > group.maxSelections ||
        (group.selectionType === "single" &&
          validOptionIds.length > 1)
      ) {
        res.status(400).json({
          message: `Invalid number of selections for ${group.name}`,
        });
        return;
      }

      for (const optionId of validOptionIds) {
        const option = group.options.find(
          (option) => option._id.toString() === optionId
        );

        if (!option || !option.isAvailable) {
          res.status(400).json({message: "One or more selected options are unavailable or invalid",
          });
          return;
        }
      }
    }

    // Check required customization groups
    for (const group of groups) {
      if (
        group.minSelections > 0 &&
        !selectedGroupIds.has(group._id.toString())
      ) {
        res.status(400).json({message: `Please select an option for ${group.name}`,
        });
        return;
      }
    }

    // Convert validated IDs into ObjectIds
    const validatedCustomizations = selectedCustomizations.map(
      (selection: {
        groupId: string;
        optionIds: string[];
      }) => ({
        groupId: new Types.ObjectId(selection.groupId),
        optionIds: selection.optionIds.map(
          (id) => new Types.ObjectId(id)
        ),
      })
    );

    // Compare customization selections consistently
    const normalizeCustomizations = (
      customizations: Array<{
        groupId: Types.ObjectId;
        optionIds: Types.ObjectId[];
      }>
    ) =>
      customizations
        .map((selection) => ({
          groupId: selection.groupId.toString(),
          optionIds: selection.optionIds
            .map((id) => id.toString())
            .sort(),
        }))
        .sort((a, b) => a.groupId.localeCompare(b.groupId));

    const newCustomizations = JSON.stringify(
      normalizeCustomizations(validatedCustomizations)
    );

    // Check whether another cart line has the same
    // menu item and customization combination.
    const existingItem = cart.items.find((item) => {
      if (item === cartItem) {
        return false;
      }

      return (
        item.menuItem.toString() === cartItem.menuItem.toString() &&
        JSON.stringify(
          normalizeCustomizations(item.selectedCustomizations)
        ) === newCustomizations
      );
    });

    // Update quantity
    if (quantity !== undefined) {
      cartItem.quantity = quantity;
    }

    // Update customizations
    cartItem.selectedCustomizations = validatedCustomizations;

    // Combine identical cart lines if necessary
    if (existingItem) {
      existingItem.quantity += cartItem.quantity;

      const itemIndex = cart.items.indexOf(cartItem);
      cart.items.splice(itemIndex, 1);
    }

    await cart.save();

    res.status(200).json({
      message: "Cart item updated successfully",
      cart,
    });
  } catch (error) {
    console.error("Update cart item error:", error);

    res.status(500).json({
      message: "Something went wrong while updating the cart item",
    });
  }
};



export const removeCartItem = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const userId = req.user?.userId;
    const { itemId } = req.params;

    if (!userId) {
      res.status(401).json({
        message: "Authentication required",
      });
      return;
    }

    // Validate cart item ID
    if (
      typeof itemId !== "string" ||
      !mongoose.Types.ObjectId.isValid(itemId)
    ) {
      res.status(400).json({
        message: "A valid cart item ID is required",
      });
      return;
    }

    // Find the customer's cart
    const cart = await Cart.findOne({ user: userId });

    if (!cart) {
      res.status(404).json({
        message: "Cart not found",
      });
      return;
    }

    // Find the specific cart item
    const cartItem = cart.items.find(
      (item) =>
        (item as typeof item & { _id: Types.ObjectId })
          ._id.toString() === itemId
    );

    if (!cartItem) {
      res.status(404).json({
        message: "Cart item not found",
      });
      return;
    }

    // Remove the item from the cart
    cart.items.splice(cart.items.indexOf(cartItem), 1);

    await cart.save();

    res.status(200).json({
      message: "Item removed from cart successfully",
      cart,
    });
  } catch (error) {
    console.error("Remove cart item error:", error);

    res.status(500).json({
      message: "Something went wrong while removing the cart item",
    });
  }
};




export const clearCart = async (req: Request,res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;

    if (!userId) {
      res.status(401).json({message: "Authentication required",
      });
      return;
    }

    // Find the customer's cart
    const cart = await Cart.findOne({ user: userId });

    if (!cart) {
      res.status(404).json({message: "Cart not found",
      });
      return;
    }

    // Remove all items from the cart
    cart.items = [];

    await cart.save();

    res.status(200).json({message: "Cart cleared successfully", cart,
    });
  } catch (error) {
    console.error("Clear cart error:", error);

    res.status(500).json({message: "Something went wrong while clearing the cart",
    });
  }
};
