import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";

const expenseSchema = new Schema(
  {
    amount: { type: Number, required: true, min: 0 },
    expenseDate: { type: Date, required: true },
    screenshotUrl: { type: String, required: true, trim: true },
    description: { type: String, trim: true, default: "" },
  },
  { timestamps: true },
);

expenseSchema.index({ expenseDate: -1 });

export type ExpenseDocument = InferSchemaType<typeof expenseSchema> & {
  _id: mongoose.Types.ObjectId;
};

export const Expense: Model<ExpenseDocument> =
  (mongoose.models.Expense as Model<ExpenseDocument> | undefined) ??
  mongoose.model<ExpenseDocument>("Expense", expenseSchema, "expenses");
