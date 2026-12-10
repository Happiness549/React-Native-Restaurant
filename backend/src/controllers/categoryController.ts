
import { Request, Response } from "express";
import Category from "../models/Category.js";

export const createCategory = async (req: Request, res: Response): Promise<void> => {
  try {
    const { name, description, image } = req.body;

    if (!name || !name.trim()) {
      res.status(400).json({message: "Category name is required",
      });
      return;
    }

    const existingCategory = await Category.findOne({name: name.trim(),
    });

    if (existingCategory) {
      res.status(409).json({message: "Category already exists",
      });
      return;
    }

    const category = await Category.create({
      name: name.trim(),
      description,
      image,
    });

    res.status(201).json({
      message: "Category created successfully",
      category,
    });
  } catch (error) {
    console.error("Create category error:", error);

    res.status(500).json({
      message: "Something went wrong while creating the category",
    });
  }
};

export const getCategories = async (req: Request, res: Response): Promise<void> => {
  try {
    const categories = await Category.find({ isActive: true }).sort({
      name: 1,
    });

    res.status(200).json({categories,});
  } catch (error) {
    console.error("Get categories error:", error);

    res.status(500).json({message: "Something went wrong while retrieving categories",
    });
  }
};

export const getAllCategories = async (req: Request, res: Response): Promise<void> => {
  try {
    const categories = await Category.find().sort({name: 1,});

    res.status(200).json({categories,});
  } catch (error) {
    console.error("Get all categories error:", error);

    res.status(500).json({message: "Something went wrong while retrieving categories",});
  }
};