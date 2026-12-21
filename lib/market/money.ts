// All money in the app is whole paise (₹1 = 100). Integers stay exact, so prices,
// order values and balances never drift the way floating-point rupees would.

/** NSE tick size: prices move in steps of ₹0.05. */
export const TICK_PAISE = 5;

const RUPEES = new Intl.NumberFormat("en-IN");

/** 294535 → "₹2,945.35"; 100000000 → "₹10,00,000.00". Pass symbol: false for dense tables. */
export const formatMoney = (paise: number, { symbol = true, sign = false } = {}) => {
  const abs = Math.abs(paise);
  const frac = abs % 100;
  const prefix = paise < 0 ? "-" : sign && paise > 0 ? "+" : "";
  return `${prefix}${symbol ? "₹" : ""}${RUPEES.format((abs - frac) / 100)}.${String(frac).padStart(2, "0")}`;
};

/** Change as a percentage of base, 2 decimals, signed: (5, 1000) → "+0.50%". Display only. */
export const formatPct = (change: number, base: number) => {
  const pct = base === 0 ? 0 : (Math.abs(change) * 100) / base;
  return `${change > 0 ? "+" : change < 0 ? "-" : ""}${pct.toFixed(2)}%`;
};
