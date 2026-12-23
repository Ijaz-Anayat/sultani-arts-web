export const MONEY_SCALE = 100;

export type OwnerShare = {
  name: string;
  percentage: number;
  active?: boolean;
};

export type OrderFinancialInputs = {
  productPrice: number;
  quantity: number;
  shippingCharge?: number;
  expenses?: number;
  advancePaid?: number;
};

export type OrderFinancials = {
  orderRevenueMinor: number;
  totalProfitMinor: number;
  profitPerPieceMinor: number;
  remainingAmountMinor: number;
  totalExpensesMinor: number;
  orderRevenue: number;
  totalProfit: number;
  profitPerPiece: number;
  remainingAmount: number;
  totalExpenses: number;
};

export function toMinorUnits(value: unknown): number {
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < 0) {
    throw new Error("Financial values must be finite non-negative numbers");
  }
  return Math.round(parsed * MONEY_SCALE);
}

export function fromMinorUnits(value: number): number {
  return value / MONEY_SCALE;
}

export function validateQuantity(value: unknown): number {
  const quantity = Number(value);
  if (!Number.isInteger(quantity) || quantity < 1) {
    throw new Error("Quantity must be a positive integer");
  }
  return quantity;
}

export function calculateOrderFinancials(input: OrderFinancialInputs): OrderFinancials {
  const quantity = validateQuantity(input.quantity);
  const productPriceMinor = toMinorUnits(input.productPrice);
  const shippingMinor = toMinorUnits(input.shippingCharge ?? 0);
  const expensesMinor = toMinorUnits(input.expenses ?? 0);
  const advanceMinor = toMinorUnits(input.advancePaid ?? 0);

  const orderRevenueMinor = productPriceMinor * quantity;
  const totalExpensesMinor = expensesMinor + shippingMinor;
  const totalProfitMinor = orderRevenueMinor - totalExpensesMinor;
  const profitPerPieceMinor = Math.round(totalProfitMinor / quantity);
  const remainingAmountMinor = orderRevenueMinor + shippingMinor - advanceMinor;

  return {
    orderRevenueMinor,
    totalProfitMinor,
    profitPerPieceMinor,
    remainingAmountMinor,
    totalExpensesMinor,
    orderRevenue: fromMinorUnits(orderRevenueMinor),
    totalProfit: fromMinorUnits(totalProfitMinor),
    profitPerPiece: fromMinorUnits(profitPerPieceMinor),
    remainingAmount: fromMinorUnits(remainingAmountMinor),
    totalExpenses: fromMinorUnits(totalExpensesMinor),
  };
}

export function validateOwnerShares(owners: OwnerShare[]): void {
  if (!Array.isArray(owners) || owners.length === 0) {
    throw new Error("At least one owner share is required");
  }

  let total = 0;
  for (const owner of owners) {
    if (!owner.active) continue;
    if (!owner.name?.trim()) throw new Error("Owner names are required");
    if (!Number.isFinite(owner.percentage) || owner.percentage < 0 || owner.percentage > 100) {
      throw new Error("Owner percentages must be between 0 and 100");
    }
    total += owner.percentage;
  }

  if (Math.round(total * 100) !== 10000) {
    throw new Error("Active owner percentages must total exactly 100%");
  }
}

export function allocateOwnerShares(totalProfitMinor: number, owners: OwnerShare[]) {
  validateOwnerShares(owners);

  const activeOwners = owners.filter((owner) => owner.active !== false);
  const sign = totalProfitMinor < 0 ? -1 : 1;
  const absoluteProfit = Math.abs(totalProfitMinor);
  const allocations = activeOwners.map((owner) => ({
    name: owner.name,
    percentage: owner.percentage,
    amountMinor: 0,
  }));

  let allocated = 0;
  allocations.forEach((allocation, index) => {
    if (index === allocations.length - 1) {
      allocation.amountMinor = sign * (absoluteProfit - allocated);
      return;
    }

    const amount = Math.floor((absoluteProfit * allocation.percentage) / 100);
    allocation.amountMinor = sign * amount;
    allocated += amount;
  });

  if (allocations.length === 1) {
    allocations[0].amountMinor = totalProfitMinor;
  }

  return allocations.map((allocation) => ({
    ...allocation,
    amount: fromMinorUnits(allocation.amountMinor),
  }));
}
