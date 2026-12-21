import { describe, expect, it } from "vitest";
import {
  checkOrder,
  heldQty,
  initialAccount,
  MAX_QUANTITY,
  parseQuantity,
  placeOrder,
  sanitizeAccount,
  STARTING_BALANCE,
  type Account,
  type OrderRequest,
} from "@/lib/account/model";

let n = 0;
const req = (over: Partial<OrderRequest> = {}): OrderRequest => ({
  id: `o${++n}`,
  symbol: "RELIANCE",
  side: "buy",
  qty: 1,
  price: 294535, // ₹2,945.35
  at: 1_700_000_000_000,
  ...over,
});

/** Places an order that must succeed and returns the new account. */
const fill = (account: Account, over: Partial<OrderRequest> = {}) => {
  const result = placeOrder(account, req(over));
  if (!result.ok) throw new Error(result.error);
  return result.account;
};

describe("parseQuantity", () => {
  it("accepts whole numbers, ignoring surrounding spaces", () => {
    expect(parseQuantity("5")).toEqual({ ok: true, qty: 5 });
    expect(parseQuantity("  12 ")).toEqual({ ok: true, qty: 12 });
    expect(parseQuantity("2.0")).toEqual({ ok: true, qty: 2 });
    expect(parseQuantity(String(MAX_QUANTITY))).toEqual({ ok: true, qty: MAX_QUANTITY });
  });

  it("rejects empty input", () => {
    expect(parseQuantity("")).toEqual({ ok: false, error: "Enter a quantity" });
    expect(parseQuantity("   ")).toEqual({ ok: false, error: "Enter a quantity" });
  });

  it("rejects zero and negatives", () => {
    for (const text of ["0", "-3", "-1.5", "0.0", "-0"]) {
      expect(parseQuantity(text)).toEqual({ ok: false, error: "Quantity must be at least 1" });
    }
  });

  it("rejects fractions", () => {
    for (const text of ["1.5", "0.5", "2.25"]) {
      expect(parseQuantity(text)).toEqual({ ok: false, error: "Quantity must be a whole number" });
    }
  });

  it("rejects text, exponents and other junk", () => {
    for (const text of ["abc", "1e3", "5 shares", "1,000", "0x10", "--2", "."]) {
      expect(parseQuantity(text)).toEqual({ ok: false, error: "Quantity must be a number" });
    }
  });

  it("rejects absurdly large numbers", () => {
    expect(parseQuantity(String(MAX_QUANTITY + 1))).toMatchObject({
      ok: false,
      error: expect.stringMatching(/more than/),
    });
    expect(parseQuantity("99999999999999999999")).toMatchObject({ ok: false });
  });
});

describe("buying", () => {
  it("reduces the balance by exactly qty × price and creates the holding", () => {
    const account = fill(initialAccount(), { qty: 3 });
    expect(account.balance).toBe(STARTING_BALANCE - 3 * 294535);
    expect(account.holdings).toEqual([{ symbol: "RELIANCE", qty: 3, invested: 3 * 294535 }]);
  });

  it("records the order with the balance and position after it", () => {
    const result = placeOrder(initialAccount(), req({ id: "abc", qty: 2, at: 42 }));
    if (!result.ok) throw new Error(result.error);
    expect(result.order).toEqual({
      id: "abc",
      symbol: "RELIANCE",
      side: "buy",
      qty: 2,
      price: 294535,
      value: 589070,
      at: 42,
      balanceAfter: STARTING_BALANCE - 589070,
      heldAfter: 2,
    });
    expect(result.account.orders).toEqual([result.order]);
  });

  it("adds to an existing holding and keeps the exact total invested", () => {
    let account = fill(initialAccount(), { qty: 10, price: 100000 });
    account = fill(account, { qty: 5, price: 130000 });
    expect(account.holdings).toEqual([{ symbol: "RELIANCE", qty: 15, invested: 10 * 100000 + 5 * 130000 }]);
  });

  it("keeps holdings in first-bought order", () => {
    let account = fill(initialAccount(), { symbol: "TCS" });
    account = fill(account, { symbol: "INFY" });
    account = fill(account, { symbol: "TCS" });
    expect(account.holdings.map((h) => h.symbol)).toEqual(["TCS", "INFY"]);
  });

  it("allows an order worth exactly the whole balance", () => {
    const account = fill(initialAccount(), { qty: 1, price: STARTING_BALANCE });
    expect(account.balance).toBe(0);
  });

  it("blocks an order one paisa over the balance, changing nothing", () => {
    const account = initialAccount();
    const result = placeOrder(account, req({ qty: 1, price: STARTING_BALANCE + 1 }));
    expect(result).toEqual({
      ok: false,
      error: "Order value ₹10,00,000.01 is more than your balance ₹10,00,000.00",
    });
    expect(account).toEqual(initialAccount());
  });
});

describe("selling", () => {
  const held = () => fill(initialAccount(), { qty: 10, price: 100000 });

  it("credits the wallet and reduces the holding", () => {
    const account = fill(held(), { side: "sell", qty: 4, price: 120000 });
    expect(account.balance).toBe(STARTING_BALANCE - 10 * 100000 + 4 * 120000);
    expect(heldQty(account, "RELIANCE")).toBe(6);
  });

  it("reduces the invested amount in proportion", () => {
    const account = fill(held(), { side: "sell", qty: 4 });
    expect(account.holdings[0]).toEqual({ symbol: "RELIANCE", qty: 6, invested: 600000 });
  });

  it("rounds the remaining invested amount half up to the paisa", () => {
    const base: Account = { balance: 0, holdings: [{ symbol: "ITC", qty: 3, invested: 100 }], orders: [] };
    // 100 × 2/3 = 66.67 → 67
    expect(fill(base, { symbol: "ITC", side: "sell", qty: 1 }).holdings[0].invested).toBe(67);

    const half: Account = { balance: 0, holdings: [{ symbol: "ITC", qty: 2, invested: 5 }], orders: [] };
    // 5 × 1/2 = 2.5 → 3
    expect(fill(half, { symbol: "ITC", side: "sell", qty: 1 }).holdings[0].invested).toBe(3);
  });

  it("removes the holding when everything is sold", () => {
    const account = fill(held(), { side: "sell", qty: 10 });
    expect(account.holdings).toEqual([]);
    expect(account.orders.at(-1)?.heldAfter).toBe(0);
  });

  it("blocks selling more than is held", () => {
    const result = placeOrder(held(), req({ side: "sell", qty: 11 }));
    expect(result).toEqual({ ok: false, error: "You hold only 10 shares of RELIANCE" });
  });

  it("says so when selling a stock that isn't held", () => {
    expect(placeOrder(initialAccount(), req({ side: "sell" }))).toEqual({
      ok: false,
      error: "You don't hold any RELIANCE to sell",
    });
    expect(checkOrder(fill(initialAccount()), "RELIANCE", "sell", 2, 1)).toBe("You hold only 1 share of RELIANCE");
  });
});

describe("rejected input", () => {
  it("refuses bad quantities and prices without changing anything", () => {
    const account = initialAccount();
    for (const qty of [0, -1, 1.5, NaN, MAX_QUANTITY + 1]) {
      expect(placeOrder(account, req({ qty })).ok).toBe(false);
    }
    expect(placeOrder(account, req({ price: 0 })).ok).toBe(false);
    expect(placeOrder(account, req({ price: 12.5 })).ok).toBe(false);
    expect(account).toEqual(initialAccount());
  });
});

describe("repeated orders", () => {
  it("ignores a second order with the same id", () => {
    const first = placeOrder(initialAccount(), req({ id: "same", qty: 2 }));
    if (!first.ok) throw new Error(first.error);
    const again = placeOrder(first.account, req({ id: "same", qty: 2 }));

    expect(again).toMatchObject({ ok: true, duplicate: true, order: first.order });
    if (!again.ok) throw new Error(again.error);
    expect(again.account).toBe(first.account);
    expect(again.account.orders).toHaveLength(1);
  });
});

describe("no floating-point drift", () => {
  it("keeps exact totals over many small orders", () => {
    let account = initialAccount();
    let spent = 0;
    for (let i = 0; i < 2000; i++) {
      const price = 5 + (i % 13) * 5; // ₹0.05 steps
      const qty = 1 + (i % 7);
      account = fill(account, { symbol: "ITC", qty, price });
      spent += qty * price;
    }
    expect(account.balance).toBe(STARTING_BALANCE - spent);
    expect(account.holdings[0].invested).toBe(spent);
    expect(Number.isInteger(account.balance)).toBe(true);
  });

  it("returns to the start after a buy and an identical sell", () => {
    let account = fill(initialAccount(), { qty: 7, price: 41260 });
    account = fill(account, { side: "sell", qty: 7, price: 41260 });
    expect(account.balance).toBe(STARTING_BALANCE);
    expect(account.holdings).toEqual([]);
  });
});

describe("sanitizeAccount", () => {
  it("keeps a valid account as it is", () => {
    const account = fill(fill(initialAccount(), { qty: 3 }), { side: "sell", qty: 1 });
    expect(sanitizeAccount(JSON.parse(JSON.stringify(account)))).toEqual(account);
  });

  it("returns null for anything that isn't an account", () => {
    for (const raw of [
      null,
      "x",
      [],
      { balance: 1.5, holdings: [], orders: [] },
      { balance: -1, holdings: [], orders: [] },
    ]) {
      expect(sanitizeAccount(raw)).toBeNull();
    }
    expect(sanitizeAccount({ balance: 5, holdings: {}, orders: [] })).toBeNull();
  });

  it("drops invalid holdings and orders but keeps the rest", () => {
    const good = fill(initialAccount(), { symbol: "TCS", qty: 2 });
    const raw = {
      balance: good.balance,
      holdings: [
        ...good.holdings,
        { symbol: "NOPE", qty: 1, invested: 1 },
        { symbol: "TCS", qty: 9, invested: 9 },
        { symbol: "ITC", qty: 0, invested: 0 },
      ],
      orders: [...good.orders, { id: "bad" }, { ...good.orders[0], value: 1 }, null],
    };
    expect(sanitizeAccount(raw)).toEqual(good);
  });
});
