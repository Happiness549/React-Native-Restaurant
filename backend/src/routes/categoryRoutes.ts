import { Router } from "express";
import {createCategory, getCategories, getAllCategories, updateCategory, deleteCategory,
} from "../controllers/categoryController.js";

import authMiddleware from "../middleware/authMiddleware.js";
import adminMiddleware from "../middleware/adminMiddleware.js";

const router = Router();

// Public route
router.get("/", getCategories);

// Admin routes
router.post("/", authMiddleware, adminMiddleware, createCategory);
router.get("/all", authMiddleware, adminMiddleware, getAllCategories);
router.put("/:id", authMiddleware, adminMiddleware, updateCategory);
router.delete("/:id", authMiddleware, adminMiddleware, deleteCategory);

export default router;