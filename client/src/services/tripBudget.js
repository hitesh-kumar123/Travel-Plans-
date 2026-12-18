// Frankfurter quotes units of each currency per INR.
export function calculateSpend(summary, rates = {}) {
  let inr = 0;
  const missing = new Set();
  for (const item of summary) {
    const currency = item.currency || "INR";
    const rate = currency === "INR" ? 1 : rates[currency];
    if (!Number.isFinite(rate) || rate <= 0) missing.add(currency);
    else inr += item.totalAmount / rate;
  }
  return { totalSpent: Math.round(inr * 100) / 100, missing: [...missing] };
}
export async function fetchRates(base, signal) {
  const res = await fetch(
    "https://api.frankfurter.dev/v1/latest?base=" + encodeURIComponent(base),
    { signal },
  );
  if (!res.ok) throw new Error("Rates unavailable");
  const data = await res.json();
  if (data.base !== base || !data.rates)
    throw new Error("Invalid exchange rates");
  return { ...data, rates: { ...data.rates, [base]: 1 } };
}

export function expensesCsv(expenses) {
  function cell(value) {
    const text = String(value ?? "");
    // Keep user-entered descriptions as text when opened in a spreadsheet.
    const literal = /^\s*[=+@-]/.test(text) ? "'" + text : text;
    return '"' + literal.replaceAll('"', '""') + '"';
  }
  const rows = expenses.map(
    ({ date, category, description, amount, currency }) =>
      [date?.slice(0, 10), category, description, amount, currency || "INR"]
        .map(cell)
        .join(","),
  );
  return (
    "\uFEFFDate,Category,Description,Amount,Currency\r\n" + rows.join("\r\n")
  );
}
