import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";

const orderSchema = new Schema({
  customer: {
    name: { type: String, required: true, trim: true },
    email: { type: String, trim: true, lowercase: true },
    phone: { type: String, trim: true, default: "" },
    address: { type: String, trim: true, default: "" },
    city: { type: String, trim: true, default: "" },
  },
  items: [
    {
      product: { type: Schema.Types.ObjectId, ref: "Product" },
      title: String,
      image: String,
      size: String,
      price: Number,
      quantity: Number,
      frameColor: String,
      framePrice: Number,
      paintingType: String,
      requestedText: String,
      designNotes: String,
      frameSize: String,
      referenceImageUrl: String,
    },
  ],
  totalAmount: { type: Number, required: true, min: 0 },
  cashOnDelivery: { type: Boolean, default: false },
  cashOnDeliveryFee: { type: Number, default: 0, min: 0 },
  orderDate: { type: Date, default: null },
  source: {
    type: String,
    enum: ["Website", "Instagram", "WhatsApp", "Other"],
    default: "Website",
  },
  country: { type: String, trim: true, default: "" },
  addressOverride: { type: String, trim: true, default: "" },
  cityOverride: { type: String, trim: true, default: "" },
  productName: { type: String, trim: true, default: "" },
  size: { type: String, trim: true, default: "" },
  quantity: { type: Number, default: 1, min: 1 },
  productPrice: { type: Number, default: null, min: 0 },
  shippingCharge: { type: Number, default: 0, min: 0 },
  expenses: { type: Number, default: 0, min: 0 },
  advancePaid: { type: Number, default: 0, min: 0 },
  fulfillmentStatus: {
    type: String,
    enum: ["Pending", "Fulfilled"],
    default: "Pending",
  },
  orderRevenue: { type: Number, default: null, min: 0 },
  totalProfit: { type: Number, default: null },
  profitPerPiece: { type: Number, default: null },
  remainingAmount: { type: Number, default: null },
  status: {
    type: String,
    enum: ["pending", "confirmed", "shipped", "delivered", "cancelled"],
    default: "pending",
  },
  createdAt: { type: Date, default: Date.now },
});

export type OrderDocument = InferSchemaType<typeof orderSchema> & {
  _id: mongoose.Types.ObjectId;
};

const cachedOrderModel = mongoose.models.Order as Model<OrderDocument> | undefined;
if (
  cachedOrderModel &&
  (!cachedOrderModel.schema.path("customer.email") ||
    !cachedOrderModel.schema.path("cashOnDelivery"))
) {
  mongoose.deleteModel("Order");
}

orderSchema.index({ orderDate: -1, createdAt: -1 });
orderSchema.index({ source: 1, fulfillmentStatus: 1 });

export const Order: Model<OrderDocument> =
  (mongoose.models.Order as Model<OrderDocument> | undefined) ??
  mongoose.model<OrderDocument>("Order", orderSchema, "orders");
