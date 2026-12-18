
import { Request, Response } from "express";

import User from "../models/User.js";
import MenuItem from "../models/MenuItems.js";
import Order from "../models/Order.js";

export const getAdminDashboard = async (
  _req: Request,
  res: Response
): Promise<void> => {
  try {
    const [
      totalCustomers,
      totalMenuItems,
      totalOrders,
      revenueResult,
      orderStatusCounts,
      recentOrders,
    ] = await Promise.all([
      User.countDocuments({ role: "customer" }),

      MenuItem.countDocuments(),

      Order.countDocuments(),

      Order.aggregate([
        {
          $match: {
            paymentStatus: "paid",
          },
        },
        {
          $group: {
            _id: null,
            totalRevenueInCents: { $sum: "$totalInCents" },
          },
        },
      ]),

      Order.aggregate([
        {
          $group: {
            _id: "$status",
            count: { $sum: 1 },
          },
        },
      ]),

      Order.find()
        .populate("user", "name surname email")
        .sort({ createdAt: -1 })
        .limit(5)
        .lean(),
    ]);

    res.status(200).json({
      message: "Dashboard data retrieved successfully",
      statistics: {
        totalCustomers,
        totalMenuItems,
        totalOrders,
        totalRevenueInCents:
          revenueResult[0]?.totalRevenueInCents ?? 0,
      },
      orderStatusCounts,
      recentOrders,
    });
  } catch (error) {
    console.error("Admin dashboard error:", error);

    res.status(500).json({
      message: "Something went wrong while loading the dashboard",
    });
  }
};
