import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin";
import { connectDB } from "@/lib/mongodb";
import { Settings } from "@/models/Settings";
import { validateOwnerShares, type OwnerShare } from "@/lib/financials";

const DEFAULT_OWNERS: OwnerShare[] = [
  { name: "Kaleem", percentage: 50, active: true },
  { name: "Abdullah", percentage: 20, active: true },
  { name: "Salman", percentage: 30, active: true },
];

export async function GET() {
  const { error } = await requireAdmin();
  if (error) return error;

  await connectDB();
  const settings = await Settings.findOne({ key: "store" }).lean();
  const owners = Array.isArray(settings?.ownerShares) && settings.ownerShares.length
    ? settings.ownerShares.map((owner) => ({ name: owner.name, percentage: owner.percentage, active: owner.active !== false }))
    : DEFAULT_OWNERS;

  return NextResponse.json({ owners, timezone: settings?.businessTimezone || "Asia/Karachi" });
}

export async function PUT(request: Request) {
  const { error } = await requireAdmin();
  if (error) return error;

  try {
    const body = (await request.json()) as { owners?: unknown };
    if (!Array.isArray(body.owners)) {
      return NextResponse.json({ error: "Owners configuration is required" }, { status: 400 });
    }

    const owners = body.owners.map((owner: unknown) => {
      const value = owner as Record<string, unknown>;
      return {
        name: String(value.name ?? "").trim(),
        percentage: Number(value.percentage),
        active: value.active !== false,
      };
    });

    validateOwnerShares(owners);
    await connectDB();
    const settings = await Settings.findOneAndUpdate(
      { key: "store" },
      { $set: { ownerShares: owners, updatedAt: new Date() } },
      { upsert: true, new: true },
    ).lean();

    return NextResponse.json({ owners: settings?.ownerShares ?? owners });
  } catch (validationError) {
    return NextResponse.json(
      { error: validationError instanceof Error ? validationError.message : "Invalid owner configuration" },
      { status: 400 },
    );
  }
}
