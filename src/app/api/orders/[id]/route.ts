import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin";
import { connectDB } from "@/lib/mongodb";
import { ORDER_STATUSES, type OrderStatus } from "@/lib/constants";
import { isValidObjectId } from "@/lib/utils";
import { Order } from "@/models/Order";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: Request, context: RouteContext) {
  const { error } = await requireAdmin();
  if (error) return error;

  const { id } = await context.params;
  if (!isValidObjectId(id)) {
    return NextResponse.json({ error: "Order not found" }, { status: 404 });
  }

  await connectDB();
  const order = await Order.findById(id).lean();
  if (!order) {
    return NextResponse.json({ error: "Order not found" }, { status: 404 });
  }

  const { mapAdminOrder } = await import("@/lib/admin-orders");
  return NextResponse.json(mapAdminOrder(order));
}

export async function PUT(request: Request, context: RouteContext) {
  const { error } = await requireAdmin();
  if (error) return error;

  const { id } = await context.params;
  if (!isValidObjectId(id)) {
    return NextResponse.json({ error: "Order not found" }, { status: 404 });
  }

  try {
    const body = (await request.json()) as Record<string, unknown>;
    await connectDB();
    const order = await Order.findById(id);
    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    if (body.status !== undefined) {
      const status = body.status as OrderStatus;
      if (!ORDER_STATUSES.includes(status)) {
        return NextResponse.json({ error: "Invalid order status" }, { status: 400 });
      }
      order.status = status;
    }

    if (body.fulfillmentStatus !== undefined) {
      if (body.fulfillmentStatus !== "Pending" && body.fulfillmentStatus !== "Fulfilled") {
        return NextResponse.json({ error: "Invalid fulfillment status" }, { status: 400 });
      }
      order.fulfillmentStatus = body.fulfillmentStatus;
    }

    const source = order.source as string;
    const isManual = ["Instagram", "WhatsApp", "Other"].includes(source);
    if (isManual) {
      if (body.source !== undefined) {
        if (!["Instagram", "WhatsApp", "Other"].includes(String(body.source))) {
          return NextResponse.json({ error: "Invalid order source" }, { status: 400 });
        }
        order.source = body.source as "Instagram" | "WhatsApp" | "Other";
      }

      const customerName = body.customerName !== undefined
        ? String(body.customerName).trim()
        : String(order.customer?.name ?? "");
      const productName = body.productName !== undefined ? String(body.productName).trim() : order.productName;
      if (!customerName || !productName) {
        return NextResponse.json({ error: "Customer name and product name are required" }, { status: 400 });
      }

      const quantity = body.quantity !== undefined ? Number(body.quantity) : Number(order.quantity ?? 1);
      const productPrice = body.productPrice !== undefined ? Number(body.productPrice) : Number(order.productPrice ?? 0);
      const shippingCharge = body.shippingCharge !== undefined ? Number(body.shippingCharge) : Number(order.shippingCharge ?? 0);
      const expenses = body.expenses !== undefined ? Number(body.expenses) : Number(order.expenses ?? 0);
      const advancePaid = body.advancePaid !== undefined ? Number(body.advancePaid) : Number(order.advancePaid ?? 0);

      if (!Number.isInteger(quantity) || quantity < 1) {
        return NextResponse.json({ error: "Quantity must be a positive integer" }, { status: 400 });
      }
      if (![productPrice, shippingCharge, expenses, advancePaid].every((value) => Number.isFinite(value) && value >= 0)) {
        return NextResponse.json({ error: "Financial values must be finite non-negative numbers" }, { status: 400 });
      }

      const { calculateOrderFinancials } = await import("@/lib/financials");
      const financials = calculateOrderFinancials({ productPrice, quantity, shippingCharge, expenses, advancePaid });
      if (advancePaid > productPrice * quantity + shippingCharge) {
        return NextResponse.json({ error: "Advance paid exceeds the payable order total" }, { status: 400 });
      }

      order.customer ??= { name: "", email: "", phone: "", address: "", city: "" };
      order.customer.name = customerName;
      if (body.country !== undefined) order.country = String(body.country).trim();
      if (body.city !== undefined) order.customer.city = String(body.city).trim();
      if (body.address !== undefined) order.customer.address = String(body.address).trim();
      if (body.orderDate !== undefined) {
        const orderDate = new Date(String(body.orderDate));
        if (Number.isNaN(orderDate.getTime())) {
          return NextResponse.json({ error: "Invalid order date" }, { status: 400 });
        }
        order.orderDate = orderDate;
      }

      order.productName = productName;
      if (body.size !== undefined) order.size = String(body.size).trim();
      order.quantity = quantity;
      order.productPrice = productPrice;
      order.shippingCharge = shippingCharge;
      order.expenses = expenses;
      order.advancePaid = advancePaid;
      order.totalAmount = financials.orderRevenue + shippingCharge;
      order.orderRevenue = financials.orderRevenue;
      order.totalProfit = financials.totalProfit;
      order.profitPerPiece = financials.profitPerPiece;
      order.remainingAmount = financials.remainingAmount;
    }

    await order.save();
    const { mapAdminOrder } = await import("@/lib/admin-orders");
    return NextResponse.json(mapAdminOrder(order.toObject()));
  } catch (err) {
    console.error("Update order failed", err);
    return NextResponse.json({ error: "Could not update order" }, { status: 500 });
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  const { error } = await requireAdmin();
  if (error) return error;

  const { id } = await context.params;
  if (!isValidObjectId(id)) {
    return NextResponse.json({ error: "Order not found" }, { status: 404 });
  }

  try {
    await connectDB();
    const deleted = await Order.findByIdAndDelete(id);
    if (!deleted) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Delete order failed", err);
    return NextResponse.json({ error: "Could not delete order" }, { status: 500 });
  }
}
