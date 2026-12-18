
import { Router } from "express"

import {getAdminDashboard,} from "../controllers/adminController.js";

import {
  getAllOrders,
  getAdminOrderById,
  updateOrderStatus,
} from "../controllers/orderController.js";

import authMiddleware from "../middleware/authMiddleware.js";
import adminMiddleware from "../middleware/adminMiddleware.js";

const router = Router();

router.use(authMiddleware);
router.use(adminMiddleware);

// Dashboard
router.get("/dashboard", getAdminDashboard);

// Order management
router.get("/orders", getAllOrders);
router.get("/orders/:orderId", getAdminOrderById);
router.patch("/orders/:orderId/status", updateOrderStatus);

export default router;
