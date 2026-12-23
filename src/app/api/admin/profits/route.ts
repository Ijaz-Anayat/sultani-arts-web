import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin";
import { connectDB } from "@/lib/mongodb";
import { Order } from "@/models/Order";
import { Settings } from "@/models/Settings";
import { allocateOwnerShares, validateOwnerShares } from "@/lib/financials";
import { mapAdminOrder } from "@/lib/admin-orders";

const DEFAULT_OWNERS = [
  { name: "Kaleem", percentage: 50, active: true },
  { name: "Abdullah", percentage: 20, active: true },
  { name: "Salman", percentage: 30, active: true },
];

function monthKey(date: Date, timezone: string) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
  }).formatToParts(date);
  const year = parts.find((part) => part.type === "year")?.value ?? "1970";
  const month = parts.find((part) => part.type === "month")?.value ?? "01";
  return `${year}-${month}`;
}

export async function GET(request: Request) {
  const { error } = await requireAdmin();
  if (error) return error;

  try {
    await connectDB();
    const url = new URL(request.url);
    const month = url.searchParams.get("month")?.trim() ?? "";
    const settings = await Settings.findOne({ key: "store" }).lean();
    const timezone = settings?.businessTimezone || "Asia/Karachi";
    const owners = Array.isArray(settings?.ownerShares) && settings.ownerShares.length
      ? settings.ownerShares.map((owner) => ({
          name: owner.name,
          percentage: owner.percentage,
          active: owner.active !== false,
        }))
      : DEFAULT_OWNERS;

    try {
      validateOwnerShares(owners);
    } catch (validationError) {
      return NextResponse.json(
        { error: validationError instanceof Error ? validationError.message : "Invalid owner configuration" },
        { status: 409 },
      );
    }

    const documents = await Order.find({ status: { $ne: "cancelled" } }).lean();
    const orders = documents.map((document) => mapAdminOrder(document));

    const lifetimeProfitMinor = Math.round(orders.reduce((sum, order) => sum + order.totalProfit * 100, 0));
    const lifetimeAllocations = allocateOwnerShares(lifetimeProfitMinor, owners);

    const monthly = new Map<string, number>();
    for (const order of orders) {
      const key = monthKey(new Date(order.orderDate), timezone);
      monthly.set(key, (monthly.get(key) ?? 0) + Math.round(order.totalProfit * 100));
    }

    const monthlyBreakdown = [...monthly.entries()].sort(([left], [right]) => right.localeCompare(left)).map(([key, profitMinor]) => ({
      month: key,
      totalProfitMinor: profitMinor,
      totalProfit: profitMinor / 100,
      owners: allocateOwnerShares(profitMinor, owners),
    }));

    const filteredOrders = month
      ? orders.filter((order) => monthKey(new Date(order.orderDate), timezone) === month)
      : orders;

    const totalRevenueMinor = Math.round(filteredOrders.reduce((sum, order) => sum + order.orderRevenue * 100, 0));
    const totalExpensesMinor = Math.round(filteredOrders.reduce((sum, order) => sum + order.totalExpenses * 100, 0));
    const totalProfitMinor = Math.round(filteredOrders.reduce((sum, order) => sum + order.totalProfit * 100, 0));

    return NextResponse.json({
      timezone,
      owners,
      lifetime: {
        totalRevenue: totalRevenueMinor / 100,
        totalExpenses: totalExpensesMinor / 100,
        totalProfit: lifetimeProfitMinor / 100,
        totalOrders: orders.length,
        totalProductsSold: orders.reduce((sum, order) => sum + order.quantity, 0),
        allocations: lifetimeAllocations,
      },
      summary: {
        totalRevenue: totalRevenueMinor / 100,
        totalExpenses: totalExpensesMinor / 100,
        totalProfit: totalProfitMinor / 100,
        totalOrders: filteredOrders.length,
        totalProductsSold: filteredOrders.reduce((sum, order) => sum + order.quantity, 0),
      },
      monthly: monthlyBreakdown,
    });
  } catch (err) {
    console.error("Profit report failed", err);
    return NextResponse.json({ error: "Failed to load profit report" }, { status: 500 });
  }
}
