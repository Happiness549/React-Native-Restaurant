
import { Request, Response } from "express";
import mongoose, { Types } from "mongoose";

import Cart from "../models/Cart.js";
import MenuItem from "../models/MenuItems.js";
import Order from "../models/Order.js";

interface IAddressInput {
  label: string;
  street: string;
  suburb: string;
  city: string;
  postalCode: string;
}

type OrderStatus =
  | "pending"
  | "confirmed"
  | "preparing"
  | "ready"
  | "out_for_delivery"
  | "delivered"
  | "collected"
  | "cancelled";

const validOrderStatuses: OrderStatus[] = [
  "pending",
  "confirmed",
  "preparing",
  "ready",
  "out_for_delivery",
  "delivered",
  "collected",
  "cancelled",
];

// CUSTOMER: Create an order
export const createOrder = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const userId = req.user?.userId;
    const { orderType, deliveryAddress } = req.body;

    if (!userId) {
      res.status(401).json({ message: "Authentication required" });
      return;
    }

    if (orderType !== "delivery" && orderType !== "collection") {
      res.status(400).json({
        message: "Order type must be delivery or collection",
      });
      return;
    }

    if (orderType === "delivery") {
      const address = deliveryAddress as IAddressInput | undefined;

      if (
        !address ||
        typeof address.label !== "string" ||
        !address.label.trim() ||
        typeof address.street !== "string" ||
        !address.street.trim() ||
        typeof address.suburb !== "string" ||
        !address.suburb.trim() ||
        typeof address.city !== "string" ||
        !address.city.trim() ||
        typeof address.postalCode !== "string" ||
        !address.postalCode.trim()
      ) {
        res.status(400).json({
          message: "A complete delivery address is required",
        });
        return;
      }
    }

    const cart = await Cart.findOne({ user: userId });

    if (!cart || cart.items.length === 0) {
      res.status(400).json({ message: "Your cart is empty" });
      return;
    }

    const orderItems = [];
    let subtotalInCents = 0;

    for (const cartItem of cart.items) {
      const menuItem = await MenuItem.findOne({
        _id: cartItem.menuItem,
        isAvailable: true,
      });

      if (!menuItem) {
        res.status(400).json({
          message: "One or more items in your cart are no longer available",
        });
        return;
      }

      const groups = menuItem.customizations as unknown as Array<{
        _id: Types.ObjectId;
        name: string;
        selectionType: "single" | "multiple";
        minSelections: number;
        maxSelections: number;
        options: Array<{
          _id: Types.ObjectId;
          name: string;
          priceAdjustmentInCents: number;
          isAvailable: boolean;
        }>;
      }>;

      const selections = cartItem.selectedCustomizations as unknown as Array<{
        groupId: Types.ObjectId;
        optionIds: Types.ObjectId[];
      }>;

      const selectedGroupIds = new Set<string>();
      const orderCustomizations = [];
      let customizationTotal = 0;

      for (const selection of selections) {
        const groupId = selection.groupId.toString();

        if (selectedGroupIds.has(groupId)) {
          res.status(400).json({
            message: "Duplicate customization groups found in your cart",
          });
          return;
        }

        selectedGroupIds.add(groupId);

        const group = groups.find(
          (item) => item._id.toString() === groupId
        );

        if (!group) {
          res.status(400).json({
            message: "A customization group is no longer valid",
          });
          return;
        }

        const optionIds = selection.optionIds.map((id) => id.toString());

        if (
          optionIds.length < group.minSelections ||
          optionIds.length > group.maxSelections ||
          (group.selectionType === "single" && optionIds.length > 1) ||
          new Set(optionIds).size !== optionIds.length
        ) {
          res.status(400).json({
            message: `Invalid selections for ${group.name}`,
          });
          return;
        }

        for (const optionId of optionIds) {
          const option = group.options.find(
            (item) => item._id.toString() === optionId
          );

          if (!option || !option.isAvailable) {
            res.status(400).json({
              message: "A selected customization is no longer available",
            });
            return;
          }

          customizationTotal += option.priceAdjustmentInCents;

          orderCustomizations.push({
            groupName: group.name,
            optionName: option.name,
            priceAdjustmentInCents: option.priceAdjustmentInCents,
          });
        }
      }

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

      const totalPriceInCents =
        (menuItem.priceInCents + customizationTotal) * cartItem.quantity;

      subtotalInCents += totalPriceInCents;

      orderItems.push({
        menuItem: menuItem._id,
        name: menuItem.name,
        basePriceInCents: menuItem.priceInCents,
        quantity: cartItem.quantity,
        customizations: orderCustomizations,
        totalPriceInCents,
      });
    }

    const deliveryFeeInCents =
      orderType === "delivery"
        ? Number(process.env.DELIVERY_FEE_IN_CENTS ?? 0)
        : 0;

    if (
      !Number.isInteger(deliveryFeeInCents) ||
      deliveryFeeInCents < 0
    ) {
      res.status(500).json({
        message: "Invalid delivery fee configuration",
      });
      return;
    }

    const order = await Order.create({
      user: new Types.ObjectId(userId),
      items: orderItems,
      orderType,
      deliveryAddress:
        orderType === "delivery"
          ? {
              label: deliveryAddress.label.trim(),
              street: deliveryAddress.street.trim(),
              suburb: deliveryAddress.suburb.trim(),
              city: deliveryAddress.city.trim(),
              postalCode: deliveryAddress.postalCode.trim(),
            }
          : undefined,
      subtotalInCents,
      deliveryFeeInCents,
      totalInCents: subtotalInCents + deliveryFeeInCents,
      status: "pending",
      paymentStatus: "pending",
      statusHistory: [
        {
          status: "pending",
          changedAt: new Date(),
          changedBy: new Types.ObjectId(userId),
        },
      ],
    });

    res.status(201).json({
      message: "Order created successfully",
      order,
    });
  } catch (error) {
    console.error("Create order error:", error);

    res.status(500).json({
      message: "Something went wrong while creating your order",
    });
  }
};

// CUSTOMER: Get logged-in customer's orders
export const getMyOrders = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const userId = req.user?.userId;

    if (!userId) {
      res.status(401).json({ message: "Authentication required" });
      return;
    }

    const orders = await Order.find({ user: userId }).sort({
      createdAt: -1,
    });

    res.status(200).json({
      message: "Orders retrieved successfully",
      orders,
    });
  } catch (error) {
    console.error("Get orders error:", error);

    res.status(500).json({
      message: "Something went wrong while retrieving your orders",
    });
  }
};

// CUSTOMER: Get one of the logged-in customer's orders
export const getOrderById = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const userId = req.user?.userId;
    const { orderId } = req.params;

    if (!userId) {
      res.status(401).json({ message: "Authentication required" });
      return;
    }

    if (
      typeof orderId !== "string" ||
      !mongoose.Types.ObjectId.isValid(orderId)
    ) {
      res.status(400).json({ message: "Invalid order ID" });
      return;
    }

    const order = await Order.findOne({
      _id: orderId,
      user: userId,
    });

    if (!order) {
      res.status(404).json({ message: "Order not found" });
      return;
    }

    res.status(200).json({
      message: "Order retrieved successfully",
      order,
    });
  } catch (error) {
    console.error("Get order error:", error);

    res.status(500).json({
      message: "Something went wrong while retrieving your order",
    });
  }
};

// ADMIN: Get all orders, with optional status and order type filters
export const getAllOrders = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { status, orderType } = req.query;

    if (
      status !== undefined &&
      (typeof status !== "string" ||
        !validOrderStatuses.includes(status as OrderStatus))
    ) {
      res.status(400).json({ message: "Invalid order status filter" });
      return;
    }

    if (
      orderType !== undefined &&
      orderType !== "delivery" &&
      orderType !== "collection"
    ) {
      res.status(400).json({ message: "Invalid order type filter" });
      return;
    }

    const filter: {
      status?: OrderStatus;
      orderType?: "delivery" | "collection";
    } = {};

    if (typeof status === "string") {
      filter.status = status as OrderStatus;
    }

    if (orderType === "delivery" || orderType === "collection") {
      filter.orderType = orderType;
    }

    const orders = await Order.find(filter)
      .populate("user", "name surname email phone")
      .sort({ createdAt: -1 });

    res.status(200).json({
      message: "Orders retrieved successfully",
      totalOrders: orders.length,
      orders,
    });
  } catch (error) {
    console.error("Get all orders error:", error);

    res.status(500).json({
      message: "Something went wrong while retrieving orders",
    });
  }
};

// ADMIN: Get any order by ID
export const getAdminOrderById = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { orderId } = req.params;

    if (
      typeof orderId !== "string" ||
      !mongoose.Types.ObjectId.isValid(orderId)
    ) {
      res.status(400).json({ message: "Invalid order ID" });
      return;
    }

    const order = await Order.findById(orderId).populate(
      "user",
      "name surname email phone"
    );

    if (!order) {
      res.status(404).json({ message: "Order not found" });
      return;
    }

    res.status(200).json({
      message: "Order retrieved successfully",
      order,
    });
  } catch (error) {
    console.error("Get admin order error:", error);

    res.status(500).json({
      message: "Something went wrong while retrieving the order",
    });
  }
};

// ADMIN: Update an order's status
export const updateOrderStatus = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const adminId = req.user?.userId;
    const { orderId } = req.params;
    const { status } = req.body;

    if (!adminId) {
      res.status(401).json({ message: "Authentication required" });
      return;
    }

    if (
      typeof orderId !== "string" ||
      !mongoose.Types.ObjectId.isValid(orderId)
    ) {
      res.status(400).json({ message: "Invalid order ID" });
      return;
    }

    if (
      typeof status !== "string" ||
      !validOrderStatuses.includes(status as OrderStatus)
    ) {
      res.status(400).json({ message: "Please provide a valid order status" });
      return;
    }

    const order = await Order.findById(orderId);

    if (!order) {
      res.status(404).json({ message: "Order not found" });
      return;
    }

    const newStatus = status as OrderStatus;

    if (order.status === newStatus) {
      res.status(400).json({
        message: "The order already has this status",
      });
      return;
    }

    if (
      order.status === "delivered" ||
      order.status === "collected" ||
      order.status === "cancelled"
    ) {
      res.status(400).json({
        message: "This order is already in a final status",
      });
      return;
    }

    if (newStatus !== "cancelled" && order.paymentStatus !== "paid") {
      res.status(400).json({
        message: "Only paid orders can be processed",
      });
      return;
    }

    const allowedNextStatuses: Record<OrderStatus, OrderStatus[]> = {
      pending: ["confirmed", "cancelled"],
      confirmed: ["preparing", "cancelled"],
      preparing: ["ready", "cancelled"],
      ready:
        order.orderType === "delivery"
          ? ["out_for_delivery", "cancelled"]
          : ["collected", "cancelled"],
      out_for_delivery: ["delivered"],
      delivered: [],
      collected: [],
      cancelled: [],
    };

    if (!allowedNextStatuses[order.status].includes(newStatus)) {
      res.status(400).json({
        message: `Cannot change order status from ${order.status} to ${newStatus}`,
      });
      return;
    }

    if (
      newStatus === "out_for_delivery" &&
      order.orderType !== "delivery"
    ) {
      res.status(400).json({
        message: "Only delivery orders can be marked out for delivery",
      });
      return;
    }

    if (newStatus === "collected" && order.orderType !== "collection") {
      res.status(400).json({
        message: "Only collection orders can be marked as collected",
      });
      return;
    }

    order.status = newStatus;
    order.statusHistory.push({
      status: newStatus,
      changedAt: new Date(),
      changedBy: new Types.ObjectId(adminId),
    });

    await order.save();

    const updatedOrder = await Order.findById(order._id).populate(
      "user",
      "name surname email phone"
    );

    res.status(200).json({
      message: "Order status updated successfully",
      order: updatedOrder,
    });
  } catch (error) {
    console.error("Update order status error:", error);

    res.status(500).json({
      message: "Something went wrong while updating the order status",
    });
  }
};
