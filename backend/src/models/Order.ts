
import mongoose, { Schema, Document, Types } from "mongoose";

type OrderStatus =
  | "pending"
  | "confirmed"
  | "preparing"
  | "ready"
  | "out_for_delivery"
  | "delivered"
  | "collected"
  | "cancelled";

interface IOrderCustomization {
  groupName: string;
  optionName: string;
  priceAdjustmentInCents: number;
}

interface IOrderItem {
  menuItem: Types.ObjectId;
  name: string;
  basePriceInCents: number;
  quantity: number;
  customizations: IOrderCustomization[];
  totalPriceInCents: number;
}

interface IDeliveryAddress {
  label: string;
  street: string;
  suburb: string;
  city: string;
  postalCode: string;
}

interface IOrderStatusHistory {
  status: OrderStatus;
  changedAt: Date;
  changedBy?: Types.ObjectId;
}

export interface IOrder extends Document {
  user: Types.ObjectId;
  items: IOrderItem[];
  orderType: "delivery" | "collection";
  deliveryAddress?: IDeliveryAddress;
  subtotalInCents: number;
  deliveryFeeInCents: number;
  totalInCents: number;
  status: OrderStatus;
  paymentStatus: "pending" | "paid" | "failed" | "refunded";
  statusHistory: IOrderStatusHistory[];
  createdAt: Date;
  updatedAt: Date;
}

const orderCustomizationSchema =
  new Schema<IOrderCustomization>(
    {
      groupName: {
        type: String,
        required: true,
      },
      optionName: {
        type: String,
        required: true,
      },
      priceAdjustmentInCents: {
        type: Number,
        required: true,
        min: 0,
        validate: Number.isInteger,
      },
    },
    { _id: false }
  );

const orderItemSchema = new Schema<IOrderItem>(
  {
    menuItem: {
      type: Schema.Types.ObjectId,
      ref: "MenuItem",
      required: true,
    },
    name: {
      type: String,
      required: true,
    },
    basePriceInCents: {
      type: Number,
      required: true,
      min: 0,
      validate: Number.isInteger,
    },
    quantity: {
      type: Number,
      required: true,
      min: 1,
      validate: Number.isInteger,
    },
    customizations: {
      type: [orderCustomizationSchema],
      default: [],
    },
    totalPriceInCents: {
      type: Number,
      required: true,
      min: 0,
      validate: Number.isInteger,
    },
  }
);

const deliveryAddressSchema = new Schema<IDeliveryAddress>(
  {
    label: {
      type: String,
      required: true,
    },
    street: {
      type: String,
      required: true,
    },
    suburb: {
      type: String,
      required: true,
    },
    city: {
      type: String,
      required: true,
    },
    postalCode: {
      type: String,
      required: true,
    },
  },
  { _id: false }
);

const orderStatusHistorySchema =
  new Schema<IOrderStatusHistory>(
    {
      status: {
        type: String,
        required: true,
        enum: [
          "pending",
          "confirmed",
          "preparing",
          "ready",
          "out_for_delivery",
          "delivered",
          "collected",
          "cancelled",
        ],
      },
      changedAt: {
        type: Date,
        default: Date.now,
      },
      changedBy: {
        type: Schema.Types.ObjectId,
        ref: "User",
      },
    },
    { _id: false }
  );

const orderSchema = new Schema<IOrder>(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    items: {
      type: [orderItemSchema],
      required: true,
      validate: {
        validator: (items: IOrderItem[]) => items.length > 0,
        message: "An order must contain at least one item",
      },
    },
    orderType: {
      type: String,
      enum: ["delivery", "collection"],
      required: true,
    },
    deliveryAddress: {
      type: deliveryAddressSchema,
    },
    subtotalInCents: {
      type: Number,
      required: true,
      min: 0,
      validate: Number.isInteger,
    },
    deliveryFeeInCents: {
      type: Number,
      required: true,
      min: 0,
      validate: Number.isInteger,
    },
    totalInCents: {
      type: Number,
      required: true,
      min: 0,
      validate: Number.isInteger,
    },
    status: {
      type: String,
      enum: [
        "pending",
        "confirmed",
        "preparing",
        "ready",
        "out_for_delivery",
        "delivered",
        "collected",
        "cancelled",
      ],
      default: "pending",
    },
    paymentStatus: {
      type: String,
      enum: ["pending", "paid", "failed", "refunded"],
      default: "pending",
    },
    statusHistory: {
      type: [orderStatusHistorySchema],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

// Validate delivery details and order calculations.
orderSchema.pre("validate", function () {
  if (this.orderType === "delivery" && !this.deliveryAddress) {
    this.invalidate(
      "deliveryAddress",
      "A delivery address is required for delivery orders"
    );
  }

  if (this.orderType === "collection" && this.deliveryAddress) {
    this.invalidate(
      "deliveryAddress",
      "Collection orders cannot have a delivery address"
    );
  }

  if (this.orderType === "collection" && this.deliveryFeeInCents !== 0) {
    this.invalidate(
      "deliveryFeeInCents",
      "Collection orders must have a delivery fee of zero"
    );
  }

  const calculatedSubtotal = this.items.reduce((sum, item) => {
    const customizationTotal = item.customizations.reduce(
      (customizationSum, customization) =>
        customizationSum + customization.priceAdjustmentInCents,
      0
    );

    const calculatedItemTotal =
      (item.basePriceInCents + customizationTotal) * item.quantity;

    if (item.totalPriceInCents !== calculatedItemTotal) {
      this.invalidate(
        "items",
        "An order item's total price is incorrect"
      );
    }

    return sum + calculatedItemTotal;
  }, 0);

  if (this.subtotalInCents !== calculatedSubtotal) {
    this.invalidate(
      "subtotalInCents",
      "Order subtotal does not match the item totals"
    );
  }

  if (this.totalInCents !== this.subtotalInCents + this.deliveryFeeInCents) {
    this.invalidate(
      "totalInCents",
      "Order total must equal subtotal plus delivery fee"
    );
  }
});

orderSchema.index({ user: 1, createdAt: -1 });
orderSchema.index({ status: 1, createdAt: -1 });

const Order = mongoose.model<IOrder>("Order", orderSchema);

export default Order;
