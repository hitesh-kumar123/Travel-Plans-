import { test } from "node:test";
import assert from "node:assert/strict";
import {
  calculateSpend,
  fetchRates,
  expensesCsv,
} from "../src/services/tripBudget.js";
import { dailyForecast } from "../src/services/forecast.js";

test("multi-currency spending uses each INR quote once and preserves the original amounts", () => {
  const summary = [
    { currency: "INR", totalAmount: 75.25 },
    { currency: "USD", totalAmount: 10 },
    { currency: "EUR", totalAmount: 5 },
  ];
  assert.deepEqual(calculateSpend(summary, { USD: 0.0125, EUR: 0.01 }), {
    totalSpent: 1375.25,
    missing: [],
  });
  assert.deepEqual(calculateSpend(summary, { USD: 0 }), {
    totalSpent: 75.25,
    missing: ["USD", "EUR"],
  });
  assert.equal(summary[1].totalAmount, 10);
});
test("rates reject the wrong base currency", async (t) => {
  t.mock.method(globalThis, "fetch", async () => ({
    ok: true,
    json: async () => ({ base: "EUR", rates: { USD: 1.02 } }),
  }));
  await assert.rejects(fetchRates("INR"), /Invalid exchange rates/);
});
test("40 intervals become 5 separate days near local noon in India", () => {
  const start = Date.UTC(2026, 11, 16, 21) / 1000;
  const input = Array.from({ length: 40 }, (_, i) => ({
    timestamp: start + i * 10800,
    temperature: 20 + i,
  }));
  const days = dailyForecast(input, 19800);
  assert.equal(days.length, 5);
  assert.deepEqual(
    days.map((d) => d.temperature),
    [23, 31, 39, 47, 55],
  );
  assert.equal(dailyForecast([{ date: "bad", temperature: 21 }]).length, 0);
});

test("expense CSV preserves currencies and escapes quotes and spreadsheet formulas", () => {
  const csv = expensesCsv([
    {
      date: "2026-12-01T16:00:00Z",
      category: "Food",
      description: 'Chai, "दो"',
      amount: 75,
      currency: "INR",
    },
    { category: "Other", description: " =1+1", amount: 5, currency: "EUR" },
  ]);
  assert.ok(csv.includes('"2026-12-01","Food","Chai, ""दो""","75","INR"'));
  assert.ok(csv.includes('"\' =1+1","5","EUR"'));
});
