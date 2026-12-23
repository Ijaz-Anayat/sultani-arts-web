import assert from "node:assert/strict";
import test from "node:test";
import {
  allocateOwnerShares,
  calculateOrderFinancials,
  validateOwnerShares,
} from "./financials";

const owners = [
  { name: "Kaleem", percentage: 50, active: true },
  { name: "Abdullah", percentage: 20, active: true },
  { name: "Salman", percentage: 30, active: true },
];

test("calculates one item with no costs", () => {
  const result = calculateOrderFinancials({ productPrice: 3200, quantity: 1 });
  assert.equal(result.orderRevenue, 3200);
  assert.equal(result.totalProfit, 3200);
  assert.equal(result.profitPerPiece, 3200);
  assert.equal(result.remainingAmount, 3200);
});

test("calculates quantity and order-level costs", () => {
  const result = calculateOrderFinancials({
    productPrice: 1000,
    quantity: 2,
    shippingCharge: 200,
    expenses: 100,
  });
  assert.equal(result.orderRevenue, 2000);
  assert.equal(result.totalExpenses, 300);
  assert.equal(result.totalProfit, 1700);
  assert.equal(result.profitPerPiece, 850);
});

test("calculates remaining amount and overpayment", () => {
  const result = calculateOrderFinancials({
    productPrice: 1500,
    quantity: 1,
    shippingCharge: 100,
    expenses: 200,
    advancePaid: 1600,
  });
  assert.equal(result.orderRevenue, 1500);
  assert.equal(result.totalProfit, 1200);
  assert.equal(result.remainingAmount, 0);
});

test("rejects invalid quantity and negative values", () => {
  assert.throws(() => calculateOrderFinancials({ productPrice: 100, quantity: 0 }), /positive integer/);
  assert.throws(() => calculateOrderFinancials({ productPrice: -1, quantity: 1 }), /non-negative/);
});

test("allocates 50/20/30 and reconciles exactly", () => {
  const allocations = allocateOwnerShares(100000, owners);
  assert.deepEqual(allocations.map((item) => item.amountMinor), [50000, 20000, 30000]);
  assert.equal(allocations.reduce((sum, item) => sum + item.amountMinor, 0), 100000);
});

test("rejects owner percentages that do not equal 100", () => {
  assert.throws(
    () => validateOwnerShares([{ name: "Kaleem", percentage: 40, active: true }]),
    /100%/,
  );
});

test("negative profit allocation reconciles", () => {
  const allocations = allocateOwnerShares(-100001, owners);
  assert.equal(allocations.reduce((sum, item) => sum + item.amountMinor, 0), -100001);
});
