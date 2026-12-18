
import { Router } from "express";

import {
  initializePayment,
  verifyPayment,
} from "../controllers/paymentController.js";

import authMiddleware from "../middleware/authMiddleware.js";

const router = Router();

router.use(authMiddleware);

router.post("/initialize", initializePayment);
router.get("/verify/:reference", verifyPayment);

export default router;
