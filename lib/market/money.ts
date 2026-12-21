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

export type ParsedMoney = { ok: true; paise: number } | { ok: false; error: string };

/**
 * Rupee text to whole paise without floating point: "1,452.3" → 145230.
 * Commas, spaces and a leading ₹ are ignored; more than 2 decimals is an error, never a rounding.
 */
export const parseMoney = (input: string): ParsedMoney => {
  const text = input.replace(/[₹,\s]/g, "");
  if (!text) return { ok: false, error: "Enter a price" };
  if (/^-\d/.test(text)) return { ok: false, error: "Price must be more than 0" };
  if (!/^\d+(\.\d+)?$/.test(text)) return { ok: false, error: "Price must be a number" };

  const [rupees, fraction = ""] = text.split(".");
  if (fraction.length > 2) return { ok: false, error: "Use at most 2 decimal places" };
  if (rupees.length > 10) return { ok: false, error: "Price is too large" };

  const paise = Number(rupees) * 100 + Number(fraction.padEnd(2, "0"));
  return paise > 0 ? { ok: true, paise } : { ok: false, error: "Price must be more than 0" };
};
