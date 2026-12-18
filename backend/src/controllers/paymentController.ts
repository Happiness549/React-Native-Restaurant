
import { Request, Response } from "express";
import mongoose, { Types } from "mongoose";
import { randomUUID } from "crypto";

import Payment from "../models/Payment.js";
import Order from "../models/Order.js";
import Cart from "../models/Cart.js";
import User from "../models/User.js";

const PAYSTACK_URL = "https://api.paystack.co";

interface PaystackResponse {
  status: boolean;
  message: string;
  data?: {
    authorization_url?: string;
    access_code?: string;
    reference?: string;
    status?: string;
    amount?: number;
    currency?: string;
    channel?: string;
    metadata?: {
      orderId?: string;
    };
    gateway_response?: string;
  };
}

const getSecretKey = (): string | null => {
  return process.env.PAYSTACK_SECRET_KEY || null;
};

// INITIALIZE PAYMENT
export const initializePayment = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const userId = req.user?.userId;
    const { orderId } = req.body;

    if (!userId) {
      res.status(401).json({ message: "Authentication required" });
      return;
    }

    if (!orderId || !mongoose.Types.ObjectId.isValid(orderId)) {
      res.status(400).json({ message: "A valid order ID is required" });
      return;
    }

    const secretKey = getSecretKey();

    if (!secretKey) {
      res.status(500).json({
        message: "Paystack secret key is not configured",
      });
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

    if (order.paymentStatus === "paid") {
      res.status(400).json({
        message: "This order has already been paid",
      });
      return;
    }

    if (order.paymentStatus === "refunded") {
      res.status(400).json({
        message: "This order has been refunded",
      });
      return;
    }

    if (order.status === "cancelled") {
      res.status(400).json({
        message: "Payment cannot be made for a cancelled order",
      });
      return;
    }

    const user = await User.findById(userId);

    if (!user) {
      res.status(404).json({ message: "Customer not found" });
      return;
    }

    if (!user.email) {
      res.status(400).json({
        message: "Customer email is required for payment",
      });
      return;
    }

    if (!Number.isInteger(order.totalInCents) || order.totalInCents <= 0) {
      res.status(400).json({
        message: "Invalid order payment amount",
      });
      return;
    }

    const reference = `restaurant-${randomUUID()}`;

    // Save the pending payment before contacting Paystack.
    const payment = await Payment.create({
      order: order._id,
      user: user._id,
      reference,
      amountInCents: order.totalInCents,
      currency: "ZAR",
      status: "pending",
    });

    const callbackUrl = process.env.PAYSTACK_CALLBACK_URL;

    const paystackResponse = await fetch(
      `${PAYSTACK_URL}/transaction/initialize`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${secretKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: user.email,
          amount: order.totalInCents,
          currency: "ZAR",
          reference,
          ...(callbackUrl ? { callback_url: callbackUrl } : {}),
          metadata: {
            orderId: order._id.toString(),
            paymentId: payment._id.toString(),
            userId: user._id.toString(),
          },
        }),
      }
    );

    const result =
      (await paystackResponse.json()) as PaystackResponse;

    if (!paystackResponse.ok || !result.status || !result.data?.authorization_url) {
      payment.status = "failed";
      payment.failureMessage = result.message || "Paystack initialization failed";
      await payment.save();

      res.status(502).json({
        message: "Unable to initialize Paystack payment",
        error: result.message,
      });
      return;
    }

    res.status(200).json({
      message: "Payment initialized successfully",
      payment: {
        id: payment._id,
        reference,
        amountInCents: payment.amountInCents,
        currency: payment.currency,
        status: payment.status,
      },
      authorizationUrl: result.data.authorization_url,
      accessCode: result.data.access_code,
    });
  } catch (error) {
    console.error("Initialize payment error:", error);

    res.status(500).json({
      message: "Something went wrong while initializing payment",
    });
  }
};

// VERIFY PAYMENT
export const verifyPayment = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const userId = req.user?.userId;
    const { reference } = req.params;

    if (!userId) {
      res.status(401).json({ message: "Authentication required" });
      return;
    }

    if (!reference || typeof reference !== "string") {
      res.status(400).json({
        message: "A valid payment reference is required",
      });
      return;
    }

    const secretKey = getSecretKey();

    if (!secretKey) {
      res.status(500).json({
        message: "Paystack secret key is not configured",
      });
      return;
    }

    const payment = await Payment.findOne({
      reference,
      user: userId,
    });

    if (!payment) {
      res.status(404).json({ message: "Payment not found" });
      return;
    }

    const order = await Order.findOne({
      _id: payment.order,
      user: userId,
    });

    if (!order) {
      res.status(404).json({ message: "Order not found" });
      return;
    }

    // Avoid processing an already verified successful payment again.
    if (payment.status === "success" && order.paymentStatus === "paid") {
      res.status(200).json({
        message: "Payment has already been verified",
        payment,
        order,
      });
      return;
    }

    const paystackResponse = await fetch(
      `${PAYSTACK_URL}/transaction/verify/${encodeURIComponent(reference)}`,
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${secretKey}`,
          "Content-Type": "application/json",
        },
      }
    );

    const result =
      (await paystackResponse.json()) as PaystackResponse;

    if (!paystackResponse.ok || !result.status || !result.data) {
      res.status(502).json({
        message: "Unable to verify payment with Paystack",
      });
      return;
    }

    const transaction = result.data;

    // Check that the transaction belongs to this exact payment and order.
    if (
      transaction.reference !== payment.reference ||
      transaction.amount !== payment.amountInCents ||
      transaction.currency !== payment.currency ||
      transaction.metadata?.orderId !== order._id.toString()
    ) {
      res.status(400).json({
        message: "Payment verification details do not match the order",
      });
      return;
    }

    if (transaction.status !== "success") {
      if (
        transaction.status === "failed" ||
        transaction.status === "abandoned" ||
        transaction.status === "reversed"
      ) {
        payment.status =
          transaction.status === "reversed"
            ? "refunded"
            : transaction.status;

        payment.failureMessage =
          transaction.gateway_response || transaction.status;

        await payment.save();
      }

      res.status(400).json({
        message: "Payment has not been completed successfully",
        paymentStatus: transaction.status,
      });
      return;
    }

    // Only mark the order paid after Paystack confirms success.
    payment.status = "success";
    payment.channel = transaction.channel;
    payment.paidAt = new Date();

    await payment.save();

    order.paymentStatus = "paid";
    await order.save();

    // Clear the cart only if it has not changed since this order was created.
    const cart = await Cart.findOne({ user: userId });

    if (
      cart &&
      cart.updatedAt.getTime() <= order.createdAt.getTime()
    ) {
      await Cart.updateOne(
        {
          _id: cart._id,
          updatedAt: { $lte: order.createdAt },
        },
        {
          $set: { items: [] },
        }
      );
    }

    res.status(200).json({
      message: "Payment verified successfully",
      payment,
      order,
    });
  } catch (error) {
    console.error("Verify payment error:", error);

    res.status(500).json({
      message: "Something went wrong while verifying payment",
    });
  }
};
