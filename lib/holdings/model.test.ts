import { describe, expect, it } from "vitest";
import type { Holding } from "@/lib/account/model";
import type { Quote } from "@/lib/market/feed";
import { STOCKS, type StockSymbol } from "@/lib/market/stocks";
import {
  applyOrder,
  buildRows,
  DEFAULT_SORT,
  defaultDir,
  sortRows,
  summarize,
  toggleSort,
  type HoldingRow,
} from "@/lib/holdings/model";

const quote = (symbol: StockSymbol, ltp: number): Quote => ({ symbol, ltp, prevClose: ltp, dir: 1, seq: 3 });
const holding = (symbol: StockSymbol, qty: number, invested: number): Holding => ({ symbol, qty, invested });

// Small seeded PRNG so runs are repeatable.
const seeded = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

describe("buildRows", () => {
  it("prices each holding exactly", () => {
    const [row] = buildRows([holding("TCS", 3, 961890)], [quote("TCS", 321055)]);
    expect(row).toEqual({
      symbol: "TCS",
      qty: 3,
      invested: 961890,
      avgCost: 320630,
      ltp: 321055,
      dir: 1,
      seq: 3,
      value: 963165,
      pnl: 1275,
    });
  });

  it("gives a negative P&L when the price is below cost, and zero at cost", () => {
    const rows = buildRows(
      [holding("ITC", 10, 413000), holding("INFY", 2, 316000)],
      [quote("ITC", 40000), quote("INFY", 158000)],
    );
    expect(rows.map((r) => r.pnl)).toEqual([-13000, 0]);
  });

  it("rounds the average cost to the paisa but keeps invested exact", () => {
    // 1 share at ₹100.00 + 2 at ₹100.05 = 30010 paise over 3 shares
    const [row] = buildRows([holding("ITC", 3, 30010)], [quote("ITC", 10005)]);
    expect(row.avgCost).toBe(10003);
    expect(row.invested).toBe(30010);
    expect(row.pnl).toBe(3 * 10005 - 30010);
  });

  it("follows the order of the holdings and skips ones with no quote", () => {
    const rows = buildRows(
      [holding("TCS", 1, 1), holding("ITC", 1, 1), holding("LT", 1, 1)],
      [quote("LT", 5), quote("TCS", 5)],
    );
    expect(rows.map((r) => r.symbol)).toEqual(["TCS", "LT"]);
  });

  it("handles no holdings", () => {
    expect(buildRows([], [])).toEqual([]);
    expect(summarize([])).toEqual({ invested: 0, value: 0, pnl: 0 });
  });
});

describe("summarize", () => {
  it("adds up the rows", () => {
    const rows = buildRows(
      [holding("TCS", 3, 961890), holding("ITC", 10, 413000)],
      [quote("TCS", 321055), quote("ITC", 40000)],
    );
    expect(summarize(rows)).toEqual({ invested: 961890 + 413000, value: 963165 + 400000, pnl: 1275 - 13000 });
  });

  it("always equals the sum of the rows, and value − invested, for any holdings and prices", () => {
    const random = seeded(7);
    for (let run = 0; run < 300; run++) {
      const held = STOCKS.filter(() => random() < 0.6).map((s) => {
        const qty = 1 + Math.floor(random() * 500);
        return holding(s.symbol, qty, qty * (1 + Math.floor(random() * 80_000)) * 5 + Math.floor(random() * 5));
      });
      const quotes = held.map((h) => quote(h.symbol, (1 + Math.floor(random() * 80_000)) * 5));
      const rows = buildRows(held, quotes);
      const total = summarize(rows);

      expect(total.invested).toBe(rows.reduce((n, r) => n + r.invested, 0));
      expect(total.value).toBe(rows.reduce((n, r) => n + r.value, 0));
      expect(total.pnl).toBe(rows.reduce((n, r) => n + r.pnl, 0));
      expect(total.pnl).toBe(total.value - total.invested);
      expect(Number.isSafeInteger(total.pnl)).toBe(true);
    }
  });
});

describe("sortRows", () => {
  const rows = (): HoldingRow[] =>
    buildRows(
      [holding("TCS", 1, 100), holding("INFY", 1, 100), holding("ITC", 1, 100), holding("LT", 1, 100)],
      [quote("TCS", 150), quote("INFY", 90), quote("ITC", 300), quote("LT", 150)],
    );
  const symbols = (sorted: HoldingRow[]) => sorted.map((r) => r.symbol);

  it("sorts by P&L, highest first by default", () => {
    expect(DEFAULT_SORT).toEqual({ key: "pnl", dir: "desc" });
    expect(symbols(sortRows(rows(), DEFAULT_SORT))).toEqual(["ITC", "LT", "TCS", "INFY"]);
  });

  it("sorts by P&L lowest first", () => {
    expect(symbols(sortRows(rows(), { key: "pnl", dir: "asc" }))).toEqual(["INFY", "LT", "TCS", "ITC"]);
  });

  it("sorts by current value in both directions", () => {
    expect(symbols(sortRows(rows(), { key: "value", dir: "desc" }))).toEqual(["ITC", "LT", "TCS", "INFY"]);
    expect(symbols(sortRows(rows(), { key: "value", dir: "asc" }))).toEqual(["INFY", "LT", "TCS", "ITC"]);
  });

  it("sorts by symbol in both directions", () => {
    expect(symbols(sortRows(rows(), { key: "symbol", dir: "asc" }))).toEqual(["INFY", "ITC", "LT", "TCS"]);
    expect(symbols(sortRows(rows(), { key: "symbol", dir: "desc" }))).toEqual(["TCS", "LT", "ITC", "INFY"]);
  });

  it("breaks ties by symbol A to Z whichever way it sorts", () => {
    // LT and TCS have the same P&L
    expect(symbols(sortRows(rows(), { key: "pnl", dir: "desc" })).slice(1, 3)).toEqual(["LT", "TCS"]);
    expect(symbols(sortRows(rows(), { key: "pnl", dir: "asc" })).slice(1, 3)).toEqual(["LT", "TCS"]);
  });

  it("reorders as prices move", () => {
    const held = [holding("TCS", 1, 100), holding("INFY", 1, 100)];
    expect(symbols(sortRows(buildRows(held, [quote("TCS", 150), quote("INFY", 120)]), DEFAULT_SORT))).toEqual([
      "TCS",
      "INFY",
    ]);
    expect(symbols(sortRows(buildRows(held, [quote("TCS", 110), quote("INFY", 120)]), DEFAULT_SORT))).toEqual([
      "INFY",
      "TCS",
    ]);
  });

  it("does not change the rows it was given", () => {
    const input = rows();
    const before = symbols(input);
    sortRows(input, { key: "symbol", dir: "desc" });
    expect(symbols(input)).toEqual(before);
  });
});

describe("toggleSort", () => {
  it("flips the direction of the active column", () => {
    expect(toggleSort({ key: "pnl", dir: "desc" }, "pnl")).toEqual({ key: "pnl", dir: "asc" });
    expect(toggleSort({ key: "pnl", dir: "asc" }, "pnl")).toEqual({ key: "pnl", dir: "desc" });
  });

  it("starts a newly chosen column in its natural direction", () => {
    expect(toggleSort({ key: "pnl", dir: "desc" }, "symbol")).toEqual({ key: "symbol", dir: "asc" });
    expect(toggleSort({ key: "symbol", dir: "asc" }, "value")).toEqual({ key: "value", dir: "desc" });
    expect(defaultDir("pnl")).toBe("desc");
  });
});

describe("applyOrder", () => {
  const held = [holding("TCS", 1, 100), holding("INFY", 1, 100), holding("ITC", 1, 100)];
  const at = (prices: [number, number, number]) =>
    buildRows(held, [quote("TCS", prices[0]), quote("INFY", prices[1]), quote("ITC", prices[2])]);
  const symbols = (r: HoldingRow[]) => r.map((x) => x.symbol);

  it("keeps a frozen order even after the P&L ranking changes", () => {
    const frozen = symbols(sortRows(at([150, 120, 90]), DEFAULT_SORT)); // TCS, INFY, ITC
    const later = at([100, 130, 170]); // live ranking is now ITC, INFY, TCS
    expect(symbols(sortRows(later, DEFAULT_SORT))).toEqual(["ITC", "INFY", "TCS"]);
    expect(symbols(applyOrder(later, frozen))).toEqual(["TCS", "INFY", "ITC"]);
  });

  it("puts rows that aren't in the order last, and ignores ones that are gone", () => {
    const rows = at([150, 120, 90]);
    expect(symbols(applyOrder(rows, ["ITC", "GONE" as StockSymbol]))).toEqual(["ITC", "TCS", "INFY"]);
  });

  it("returns a copy and handles empty input", () => {
    const rows = at([150, 120, 90]);
    expect(applyOrder(rows, symbols(rows))).not.toBe(rows);
    expect(applyOrder([], ["TCS"])).toEqual([]);
  });
});
