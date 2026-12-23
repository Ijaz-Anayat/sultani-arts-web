import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin";
import { connectDB } from "@/lib/mongodb";
import { Expense } from "@/models/Expense";

export async function GET(request: Request) {
  const { error } = await requireAdmin();
  if (error) return error;

  await connectDB();
  const url = new URL(request.url);
  const page = Math.max(1, Number(url.searchParams.get("page") ?? 1) || 1);
  const limit = Math.min(100, Math.max(1, Number(url.searchParams.get("limit") ?? 25) || 25));
  const expenses = await Expense.find().sort({ expenseDate: -1, createdAt: -1 }).lean();
  const start = (page - 1) * limit;

  return NextResponse.json({
    expenses: expenses.slice(start, start + limit),
    pagination: { page, limit, total: expenses.length, pages: Math.max(1, Math.ceil(expenses.length / limit)) },
  });
}

export async function POST(request: Request) {
  const { error } = await requireAdmin();
  if (error) return error;

  try {
    const body = (await request.json()) as Record<string, unknown>;
    const amount = Number(body.amount);
    const expenseDate = new Date(String(body.expenseDate ?? ""));
    const screenshotUrl = String(body.screenshotUrl ?? "").trim();

    if (!Number.isFinite(amount) || amount < 0) {
      return NextResponse.json({ error: "Amount must be a valid non-negative number" }, { status: 400 });
    }
    if (amount === 0) {
      return NextResponse.json({ error: "Amount must be greater than zero" }, { status: 400 });
    }
    if (Number.isNaN(expenseDate.getTime())) {
      return NextResponse.json({ error: "Valid expense date is required" }, { status: 400 });
    }
    if (!screenshotUrl) {
      return NextResponse.json({ error: "Screenshot is required" }, { status: 400 });
    }

    await connectDB();
    const expense = await Expense.create({
      amount,
      expenseDate,
      screenshotUrl,
      description: String(body.description ?? "").trim(),
    });

    return NextResponse.json(expense, { status: 201 });
  } catch (err) {
    console.error("Create expense failed", err);
    return NextResponse.json({ error: "Could not save expense" }, { status: 500 });
  }
}
