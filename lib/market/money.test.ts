import { describe, expect, it } from "vitest";
import { formatMoney, formatPct } from "@/lib/market/money";
import { STOCKS } from "@/lib/market/stocks";

describe("formatMoney", () => {
  it("formats paise as rupees with Indian grouping", () => {
    expect(formatMoney(294535)).toBe("₹2,945.35");
    expect(formatMoney(100000000)).toBe("₹10,00,000.00");
    expect(formatMoney(5)).toBe("₹0.05");
    expect(formatMoney(0)).toBe("₹0.00");
  });

  it("handles signs and the bare-number form", () => {
    expect(formatMoney(-1250)).toBe("-₹12.50");
    expect(formatMoney(1250, { sign: true })).toBe("+₹12.50");
    expect(formatMoney(-1250, { symbol: false })).toBe("-12.50");
    expect(formatMoney(0, { sign: true })).toBe("₹0.00");
  });
});

describe("formatPct", () => {
  it("formats signed percentages to 2 decimals", () => {
    expect(formatPct(5, 1000)).toBe("+0.50%");
    expect(formatPct(-5, 1000)).toBe("-0.50%");
    expect(formatPct(0, 1000)).toBe("0.00%");
    expect(formatPct(10, 0)).toBe("+0.00%");
  });
});

describe("STOCKS", () => {
  it("has the 10 required symbols with prices on the ₹0.05 grid", () => {
    expect(STOCKS.map((s) => s.symbol)).toEqual([
      "RELIANCE",
      "TCS",
      "INFY",
      "HDFCBANK",
      "ICICIBANK",
      "SBIN",
      "ITC",
      "LT",
      "BHARTIARTL",
      "AXISBANK",
    ]);
    for (const s of STOCKS) expect(s.prevClose % 5).toBe(0);
  });
});
