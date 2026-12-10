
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

export const updateCategory = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { name, description, image, isActive } = req.body;

    const category = await Category.findById(id);

    if (!category) {
      res.status(404).json({message: "Category not found",
      });
      return;
    }

    if (name !== undefined) {
      if (typeof name !== "string" || !name.trim()) {
        res.status(400).json({
          message: "Category name cannot be empty",
        });
        return;
      }

      const existingCategory = await Category.findOne({
        name: name.trim(),
        _id: { $ne: id },
      });

      if (existingCategory) {
        res.status(409).json({message: "Category name already exists",
        });
        return;
      }

      category.name = name.trim();
    }

    if (description !== undefined) category.description = description;
    if (image !== undefined) category.image = image;
    if (isActive !== undefined) category.isActive = isActive;

    await category.save();

    res.status(200).json({
      message: "Category updated successfully",
      category,
    });
  } catch (error) {
    console.error("Update category error:", error);

    res.status(500).json({
      message: "Something went wrong while updating the category",
    });
  }
};

export const deleteCategory = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const category = await Category.findById(id);

    if (!category) {res.status(404).json({message: "Category not found",});
      return;
    }

    category.isActive = false;

    await category.save();

    res.status(200).json({message: "Category deactivated successfully",category,});
  } catch (error) {
    console.error("Delete category error:", error);

    res.status(500).json({message: "Something went wrong while deactivating the category",});
  }
};