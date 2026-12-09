
import mongoose, { Schema, Document, Types } from "mongoose";

interface ICustomizationOption {
  name: string;
  priceAdjustmentInCents: number;
  isAvailable: boolean;
}

interface ICustomizationGroup {
  name: string;
  selectionType: "single" | "multiple";
  minSelections: number;
  maxSelections: number;
  options: ICustomizationOption[];
}

export interface IMenuItem extends Document {
  name: string;
  description?: string;
  priceInCents: number;
  category: Types.ObjectId;
  image?: string;
  isAvailable: boolean;
  customizations: ICustomizationGroup[];
  createdAt: Date;
  updatedAt: Date;
}

const customizationOptionSchema = new Schema<ICustomizationOption>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    priceAdjustmentInCents: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
      validate: {
        validator: Number.isInteger,
        message: "Price adjustment must be a whole number of cents",
      },
    },
    isAvailable: {
      type: Boolean,
      default: true,
    },
  }
);

const customizationGroupSchema = new Schema<ICustomizationGroup>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    selectionType: {
      type: String,
      enum: ["single", "multiple"],
      required: true,
    },
    minSelections: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
      validate: {
        validator: Number.isInteger,
        message: "Minimum selections must be a whole number",
      },
    },
    maxSelections: {
      type: Number,
      required: true,
      min: 1,
      validate: {
        validator: Number.isInteger,
        message: "Maximum selections must be a whole number",
      },
    },
    options: {
      type: [customizationOptionSchema],
      required: true,
      validate: {
        validator: (options: ICustomizationOption[]) =>
          options.length > 0,
        message: "A customization group must have at least one option",
      },
    },
  }
);

const menuItemSchema = new Schema<IMenuItem>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      trim: true,
    },
    priceInCents: {
      type: Number,
      required: true,
      min: 0,
      validate: {
        validator: Number.isInteger,
        message: "Price must be a whole number of cents",
      },
    },
    category: {
      type: Schema.Types.ObjectId,
      ref: "Category",
      required: true,
    },
    image: {
      type: String,
    },
    isAvailable: {
      type: Boolean,
      default: true,
    },
    customizations: {
      type: [customizationGroupSchema],
      default: [],
      validate: {
        validator: (groups: ICustomizationGroup[]) =>
          groups.every((group) =>
            group.minSelections <= group.maxSelections &&
            group.maxSelections <= group.options.length &&
            (group.selectionType !== "single" ||
              group.maxSelections === 1)
          ),
        message:
          "Invalid customization selection rules. Check minimum, maximum and selection type.",
      },
    },
  },
  {
    timestamps: true,
  }
);

const MenuItem = mongoose.model<IMenuItem>(
  "MenuItem",
  menuItemSchema
);

export default MenuItem;
