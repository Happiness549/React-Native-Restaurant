import express from "express";
import {createMenuItem, getMenuItems, getAllMenuItems, updateMenuItem, deleteMenuItem,} from "../controllers/menuItemController.js";

const router = express.Router();

router.post("/", createMenuItem);
router.get("/", getMenuItems);
router.get("/all", getAllMenuItems);
router.put("/:id", updateMenuItem);
router.delete("/:id", deleteMenuItem);

export default router;