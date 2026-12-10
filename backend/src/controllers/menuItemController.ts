import { Request, Response } from "express";
import MenuItem from "../models/MenuItems.js";
import Category from "../models/Category.js";
import mongoose from "mongoose";

export const createMenuItem = async (req: Request, res: Response): Promise<void> => {
  try {
    const {name, description, priceInCents, category, image, customizations,} = req.body;

    if (!name || typeof name !== "string" || !name.trim()) {
      res.status(400).json({message: "Menu item name is required",});
      return;
    }

    if (
      !Number.isInteger(priceInCents) || priceInCents < 0) {
      res.status(400).json({message: "Price must be a valid amount in cents", });
      return;
    }

    if (!category || !mongoose.Types.ObjectId.isValid(category)) {
      res.status(400).json({message: "A valid category ID is required",});
      return;
    }

    const existingCategory = await Category.findOne({_id: category, isActive: true,});

    if (!existingCategory) {res.status(404).json({message: "Category not found or inactive",});
      return;
    }

    const menuItem = await MenuItem.create({name: name.trim(), description, priceInCents, category, image, customizations,});

    res.status(201).json({message: "Menu item created successfully", menuItem,});
  } catch (error) {
    console.error("Create menu item error:", error);

    res.status(500).json({message: "Something went wrong while creating the menu item",});
  }
};

export const getMenuItems = async (req: Request,res: Response): Promise<void> => {
  try {
    const menuItems = await MenuItem.find({isAvailable: true,})
      .populate({path: "category",match: { isActive: true },})
      .sort({ name: 1 });

    const availableMenuItems = menuItems.filter((item) => item.category !== null);

    res.status(200).json({menuItems: availableMenuItems,});
  } catch (error) {
    console.error("Get menu items error:", error);

    res.status(500).json({message: "Something went wrong while retrieving menu items",});
  }
};

export const getAllMenuItems = async (req: Request, res: Response): Promise<void> => {
  try {
    const menuItems = await MenuItem.find()
      .populate("category")
      .sort({ name: 1 });

    res.status(200).json({menuItems,});
  } catch (error) {
    console.error("Get all menu items error:", error);

    res.status(500).json({message: "Something went wrong while retrieving menu items",});
  }
};