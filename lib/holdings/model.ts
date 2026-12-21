import { averageCost, type Holding } from "@/lib/account/model";
import type { Quote } from "@/lib/market/feed";
import type { StockSymbol } from "@/lib/market/stocks";

// Amounts are whole paise. P&L and totals are exact; only percentages and the average cost
// are rounded, and only when displayed.

export type HoldingRow = {
  symbol: StockSymbol;
  qty: number;
  invested: number; // exact total paid for the shares still held
  avgCost: number; // invested ÷ qty, rounded to the paisa (display only)
  ltp: number;
  dir: -1 | 0 | 1; // direction of the last tick, for the flash
  seq: number;
  value: number; // qty × ltp
  pnl: number; // value − invested
};

/** One row per holding, priced from `quotes`; a holding with no quote is left out. */
export const buildRows = (holdings: readonly Holding[], quotes: readonly Quote[]): HoldingRow[] => {
  const bySymbol = new Map(quotes.map((q) => [q.symbol, q]));
  return holdings.flatMap((h) => {
    const quote = bySymbol.get(h.symbol);
    if (!quote) return [];
    const value = h.qty * quote.ltp;
    return [
      {
        symbol: h.symbol,
        qty: h.qty,
        invested: h.invested,
        avgCost: averageCost(h),
        ltp: quote.ltp,
        dir: quote.dir,
        seq: quote.seq,
        value,
        pnl: value - h.invested,
      },
    ];
  });
};

export type Summary = { invested: number; value: number; pnl: number };

/** Totals over the same rows the table shows, so they always add up to what's on screen. */
export const summarize = (rows: readonly HoldingRow[]): Summary =>
  rows.reduce(
    (total, r) => ({ invested: total.invested + r.invested, value: total.value + r.value, pnl: total.pnl + r.pnl }),
    { invested: 0, value: 0, pnl: 0 },
  );

export type SortKey = "pnl" | "symbol" | "value";
export type SortDir = "asc" | "desc";
export type Sort = { key: SortKey; dir: SortDir };

export const DEFAULT_SORT: Sort = { key: "pnl", dir: "desc" };

/** The direction a column starts in when first chosen: numbers high to low, symbols A to Z. */
export const defaultDir = (key: SortKey): SortDir => (key === "symbol" ? "asc" : "desc");

/** Choosing the active column flips its direction; choosing another starts it in its natural one. */
export const toggleSort = (current: Sort, key: SortKey): Sort =>
  current.key === key ? { key, dir: current.dir === "asc" ? "desc" : "asc" } : { key, dir: defaultDir(key) };

/** Sorted copy. Equal values fall back to symbol A to Z so rows never swap places for no reason. */
export const sortRows = (rows: readonly HoldingRow[], { key, dir }: Sort): HoldingRow[] => {
  const sign = dir === "asc" ? 1 : -1;
  return [...rows].sort((a, b) => {
    const diff = key === "symbol" ? a.symbol.localeCompare(b.symbol) : a[key] - b[key];
    return diff !== 0 ? sign * diff : a.symbol.localeCompare(b.symbol);
  });
};

/** `rows` arranged as in `order`; rows missing from it go last, in their current order. */
export const applyOrder = (rows: readonly HoldingRow[], order: readonly StockSymbol[]): HoldingRow[] => {
  const rank = new Map(order.map((symbol, i) => [symbol, i]));
  return [...rows].sort((a, b) => (rank.get(a.symbol) ?? order.length) - (rank.get(b.symbol) ?? order.length));
};
