import { calculateOrderFinancials } from "@/lib/financials";

export type OrderSource = "Website" | "Instagram" | "WhatsApp" | "Other";
export type FulfillmentStatus = "Pending" | "Fulfilled";

export type AdminOrderRecord = {
  _id: string;
  orderDate: string;
  createdAt: string;
  source: OrderSource;
  customerName: string;
  country: string;
  city: string;
  address: string;
  productName: string;
  size: string;
  quantity: number;
  productPrice: number;
  shippingCharge: number;
  expenses: number;
  advancePaid: number;
  fulfillmentStatus: FulfillmentStatus;
  orderStatus: string;
  orderRevenue: number;
  totalProfit: number;
  profitPerPiece: number;
  remainingAmount: number;
  totalExpenses: number;
  items: Array<{ title: string; size: string; quantity: number; price: number }>;
  isManual: boolean;
};

export function mapAdminOrder(order: any): AdminOrderRecord {
  const source: OrderSource = ["Instagram", "WhatsApp", "Other"].includes(order.source)
    ? order.source
    : "Website";
  const isManual = source !== "Website";
  const originalStatus = String(order.status ?? "pending");
  const fulfillmentStatus: FulfillmentStatus =
    order.fulfillmentStatus === "Fulfilled" || ["shipped", "delivered"].includes(originalStatus)
      ? "Fulfilled"
      : "Pending";

  let quantity = 1;
  let productPrice = 0;
  let shippingCharge = 0;
  let expenses = 0;
  let advancePaid = 0;
  let productName = "";
  let size = "";
  const items: Array<{ title: string; size: string; quantity: number; price: number }> = Array.isArray(order.items)
    ? order.items.map((item: any) => ({
        title: String(item.title ?? ""),
        size: String(item.size ?? ""),
        quantity: Number(item.quantity ?? 1),
        price: Number(item.price ?? 0),
      }))
    : [];

  if (isManual) {
    quantity = Number(order.quantity ?? 1);
    productPrice = Number(order.productPrice ?? 0);
    shippingCharge = Number(order.shippingCharge ?? 0);
    expenses = Number(order.expenses ?? 0);
    advancePaid = Number(order.advancePaid ?? 0);
    productName = String(order.productName ?? "");
    size = String(order.size ?? "");
  } else {
    quantity = items.reduce((sum, item) => sum + item.quantity, 0) || 1;
    productPrice = quantity > 0
      ? items.reduce((sum, item) => sum + item.price * item.quantity, 0) / quantity
      : 0;
    shippingCharge = Number(order.cashOnDeliveryFee ?? 0);
    productName = items.map((item) => item.title).filter(Boolean).join(" + ") || "Website order";
    size = items.map((item) => item.size).filter(Boolean).join(" + ");
  }

  const financials = calculateOrderFinancials({
    productPrice,
    quantity,
    shippingCharge,
    expenses,
    advancePaid,
  });

  return {
    _id: String(order._id),
    orderDate: new Date(order.orderDate ?? order.createdAt).toISOString(),
    createdAt: new Date(order.createdAt).toISOString(),
    source,
    customerName: String(order.customer?.name ?? ""),
    country: String(order.country ?? ""),
    city: String(order.cityOverride ?? order.customer?.city ?? ""),
    address: String(order.addressOverride ?? order.customer?.address ?? ""),
    productName,
    size,
    quantity,
    productPrice,
    shippingCharge,
    expenses,
    advancePaid,
    fulfillmentStatus,
    orderStatus: originalStatus,
    orderRevenue: financials.orderRevenue,
    totalProfit: financials.totalProfit,
    profitPerPiece: financials.profitPerPiece,
    remainingAmount: financials.remainingAmount,
    totalExpenses: financials.totalExpenses,
    items,
    isManual,
  };
}
