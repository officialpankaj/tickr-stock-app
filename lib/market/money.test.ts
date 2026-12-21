import { describe, expect, it } from "vitest";
import { formatMoney, formatPct, parseMoney } from "@/lib/market/money";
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

describe("parseMoney", () => {
  it("turns rupee text into whole paise", () => {
    expect(parseMoney("1452.3")).toEqual({ ok: true, paise: 145230 });
    expect(parseMoney("1452.30")).toEqual({ ok: true, paise: 145230 });
    expect(parseMoney("7")).toEqual({ ok: true, paise: 700 });
    expect(parseMoney("0.5")).toEqual({ ok: true, paise: 50 });
    expect(parseMoney("0.05")).toEqual({ ok: true, paise: 5 });
  });

  it("ignores commas, spaces and a leading ₹", () => {
    expect(parseMoney("1,452.30")).toEqual({ ok: true, paise: 145230 });
    expect(parseMoney("₹ 1,45,230.50")).toEqual({ ok: true, paise: 14523050 });
    expect(parseMoney("  12.5 ")).toEqual({ ok: true, paise: 1250 });
  });

  it("is exact where floating point would drift", () => {
    // 4.35 * 100 is 434.99999999999994 and 1.15 * 100 is 114.99999999999999 as floats
    for (const [text, paise] of [
      ["4.35", 435],
      ["1.15", 115],
      ["0.07", 7],
      ["19.99", 1999],
      ["8.2", 820],
    ] as const) {
      expect(parseMoney(text)).toEqual({ ok: true, paise });
    }
  });

  it("asks for a price when empty", () => {
    expect(parseMoney("")).toEqual({ ok: false, error: "Enter a price" });
    expect(parseMoney("  ₹ ")).toEqual({ ok: false, error: "Enter a price" });
  });

  it("rejects zero and negatives", () => {
    for (const text of ["0", "0.00", "-5", "-0.5", "-0"]) {
      expect(parseMoney(text)).toEqual({ ok: false, error: "Price must be more than 0" });
    }
  });

  it("rejects text, exponents and malformed numbers", () => {
    for (const text of ["abc", "1e3", "1.2.3", ".5", "5.", "12abc", "0x10"]) {
      expect(parseMoney(text)).toEqual({ ok: false, error: "Price must be a number" });
    }
  });

  it("rejects more than 2 decimals instead of rounding", () => {
    expect(parseMoney("1.234")).toEqual({ ok: false, error: "Use at most 2 decimal places" });
    expect(parseMoney("0.001")).toEqual({ ok: false, error: "Use at most 2 decimal places" });
  });

  it("rejects absurdly large prices", () => {
    expect(parseMoney("99999999999")).toEqual({ ok: false, error: "Price is too large" });
    expect(parseMoney("9999999999")).toMatchObject({ ok: true });
  });
});
