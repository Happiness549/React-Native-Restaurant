
import mongoose, { Schema, Document, Types } from "mongoose";

interface ISelectedCustomization {
  groupId: Types.ObjectId;
  optionIds: Types.ObjectId[];
}

interface ICartItem {
  menuItem: Types.ObjectId;
  quantity: number;
  selectedCustomizations: ISelectedCustomization[];
}

export interface ICart extends Document {
  user: Types.ObjectId;
  items: ICartItem[];
  createdAt: Date;
  updatedAt: Date;
}

const selectedCustomizationSchema =
  new Schema<ISelectedCustomization>(
    {
      groupId: {
        type: Schema.Types.ObjectId,
        required: true,
      },
      optionIds: {
        type: [Schema.Types.ObjectId],
        default: [],
      },
    },
    { _id: false }
  );

const cartItemSchema = new Schema<ICartItem>(
  {
    menuItem: {
      type: Schema.Types.ObjectId,
      ref: "MenuItem",
      required: true,
    },
    quantity: {
      type: Number,
      required: true,
      default: 1,
      min: 1,
      validate: {
        validator: Number.isInteger,
        message: "Quantity must be a whole number",
      },
    },
    selectedCustomizations: {
      type: [selectedCustomizationSchema],
      default: [],
    },
  }
);

const cartSchema = new Schema<ICart>(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    items: {
      type: [cartItemSchema],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

// Each user can have only one cart.
cartSchema.index({ user: 1 }, { unique: true });

const Cart = mongoose.model<ICart>("Cart", cartSchema);

export default Cart;
