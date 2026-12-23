import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin";
import { connectDB } from "@/lib/mongodb";
import { Order } from "@/models/Order";
import { Settings } from "@/models/Settings";
import { allocateOwnerShares, validateOwnerShares } from "@/lib/financials";
import { mapAdminOrder } from "@/lib/admin-orders";
import { Expense } from "@/models/Expense";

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

    const [documents, expenseDocuments] = await Promise.all([
      Order.find({ status: { $ne: "cancelled" } }).lean(),
      Expense.find().lean(),
    ]);
    const orders = documents.map((document) => mapAdminOrder(document));

    const lifetimeOrderRevenueMinor = Math.round(orders.reduce((sum, order) => sum + order.orderRevenue * 100, 0));
    const lifetimeOrderExpensesMinor = Math.round(orders.reduce((sum, order) => sum + order.totalExpenses * 100, 0));
    const standaloneLifetimeExpensesMinor = Math.round(expenseDocuments.reduce((sum, expense) => sum + Number(expense.amount ?? 0) * 100, 0));
    const standaloneLifetimeProfitMinor = Math.round(orders.reduce((sum, order) => sum + order.totalProfit * 100, 0)) - standaloneLifetimeExpensesMinor;
    const lifetimeProfitMinor = standaloneLifetimeProfitMinor;
    const lifetimeAllocations = allocateOwnerShares(lifetimeProfitMinor, owners);

    const monthly = new Map<string, number>();
    for (const order of orders) {
      const key = monthKey(new Date(order.orderDate), timezone);
      monthly.set(key, (monthly.get(key) ?? 0) + Math.round(order.totalProfit * 100));
    }
    for (const expense of expenseDocuments) {
      const key = monthKey(new Date(expense.expenseDate), timezone);
      monthly.set(key, (monthly.get(key) ?? 0) - Math.round(Number(expense.amount ?? 0) * 100));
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
    const orderExpensesMinor = Math.round(filteredOrders.reduce((sum, order) => sum + order.totalExpenses * 100, 0));
    const standaloneFilteredExpenses = expenseDocuments.filter((expense) =>
      month ? monthKey(new Date(expense.expenseDate), timezone) === month : true,
    );
    const standaloneExpensesMinor = Math.round(standaloneFilteredExpenses.reduce((sum, expense) => sum + Number(expense.amount ?? 0) * 100, 0));
    const totalExpensesMinor = orderExpensesMinor + standaloneExpensesMinor;
    const totalProfitMinor = Math.round(filteredOrders.reduce((sum, order) => sum + order.totalProfit * 100, 0)) - standaloneExpensesMinor;

    return NextResponse.json({
      timezone,
      owners,
      lifetime: {
        totalRevenue: lifetimeOrderRevenueMinor / 100,
        totalExpenses: (lifetimeOrderExpensesMinor + standaloneLifetimeExpensesMinor) / 100,
        standaloneExpenses: standaloneLifetimeExpensesMinor / 100,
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
