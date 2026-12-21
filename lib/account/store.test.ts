import { describe, expect, it, vi } from "vitest";
import { STARTING_BALANCE } from "@/lib/account/model";
import { ACCOUNT_KEY, AccountStore } from "@/lib/account/store";
import type { StockSymbol } from "@/lib/market/stocks";

const memoryStorage = () => {
  const map = new Map<string, string>();
  return { map, getItem: (k: string) => map.get(k) ?? null, setItem: (k: string, v: string) => void map.set(k, v) };
};

type Storage = ReturnType<typeof memoryStorage>;

const open = (storage: Storage, price = 100000) =>
  new AccountStore({ storage: () => storage, priceOf: () => price, now: () => 1_700_000_000_000 });

const buy = (store: AccountStore, id: string, qty: number, symbol: StockSymbol = "TCS") =>
  store.place({ id, symbol, side: "buy", qty });

describe("a new account", () => {
  it("starts with ₹10,00,000, nothing held and no orders, without writing", () => {
    const storage = memoryStorage();
    expect(open(storage).getSnapshot()).toEqual({ balance: STARTING_BALANCE, holdings: [], orders: [] });
    expect(storage.map.size).toBe(0);
  });
});

describe("placing orders", () => {
  it("fills at the store's current price and updates everything in one write", () => {
    const storage = memoryStorage();
    const store = open(storage, 41260);
    const result = store.place({ id: "a", symbol: "ITC", side: "buy", qty: 5 });

    expect(result).toMatchObject({ ok: true, order: { price: 41260, value: 206300, qty: 5 } });
    expect(store.getSnapshot().balance).toBe(STARTING_BALANCE - 206300);
    expect(JSON.parse(storage.map.get(ACCOUNT_KEY)!)).toEqual(store.getSnapshot());
  });

  it("reads the price at the moment of submission", () => {
    let price = 100000;
    const store = new AccountStore({ storage: () => memoryStorage(), priceOf: () => price });
    price = 100005;
    const result = buy(store, "a", 2);
    expect(result).toMatchObject({ ok: true, order: { price: 100005, value: 200010 } });
  });

  it("returns the error and leaves the account and storage alone when blocked", () => {
    const storage = memoryStorage();
    const store = open(storage, STARTING_BALANCE);
    buy(store, "a", 1); // spends everything
    const before = storage.map.get(ACCOUNT_KEY);

    expect(buy(store, "b", 1)).toMatchObject({ ok: false, error: expect.stringMatching(/more than your balance/) });
    expect(store.place({ id: "c", symbol: "TCS", side: "sell", qty: 2 })).toMatchObject({
      ok: false,
      error: "You hold only 1 share of TCS",
    });
    expect(storage.map.get(ACCOUNT_KEY)).toBe(before);
    expect(store.getSnapshot().orders).toHaveLength(1);
  });

  it("places one order when the same id is submitted twice", () => {
    const storage = memoryStorage();
    const store = open(storage);
    const first = buy(store, "double-click", 3);
    const second = buy(store, "double-click", 3);

    expect(second).toEqual(first);
    expect(store.getSnapshot().orders).toHaveLength(1);
    expect(store.getSnapshot().balance).toBe(STARTING_BALANCE - 300000);
  });

  it("notifies subscribers once per order", () => {
    const store = open(memoryStorage());
    const listener = vi.fn();
    store.subscribe(listener);
    buy(store, "a", 1);
    buy(store, "a", 1); // duplicate
    expect(listener).toHaveBeenCalledTimes(1);
  });
});

describe("persistence", () => {
  it("restores balance, holdings and orders after a reload", () => {
    const storage = memoryStorage();
    const first = open(storage);
    buy(first, "a", 4);
    buy(first, "b", 2, "INFY");
    first.place({ id: "c", symbol: "TCS", side: "sell", qty: 1 });

    const reloaded = open(storage).getSnapshot();
    expect(reloaded).toEqual(first.getSnapshot());
    expect(reloaded.holdings.map((h) => [h.symbol, h.qty])).toEqual([
      ["TCS", 3],
      ["INFY", 2],
    ]);
    expect(reloaded.orders.map((o) => o.id)).toEqual(["a", "b", "c"]);
  });

  it("starts fresh when the stored data is corrupt", () => {
    const storage = memoryStorage();
    storage.map.set(ACCOUNT_KEY, "{oops");
    expect(open(storage).getSnapshot().balance).toBe(STARTING_BALANCE);
    storage.map.set(ACCOUNT_KEY, JSON.stringify({ balance: "lots" }));
    expect(open(storage).getSnapshot().balance).toBe(STARTING_BALANCE);
  });

  it("keeps working in memory when storage refuses writes", () => {
    const store = new AccountStore({
      storage: () => ({
        getItem: () => null,
        setItem: () => {
          throw new Error("quota");
        },
      }),
      priceOf: () => 100000,
    });
    buy(store, "a", 1);
    buy(store, "b", 1);
    expect(store.getSnapshot().orders).toHaveLength(2);
  });
});

describe("two tabs", () => {
  it("can't both spend the same money", () => {
    const storage = memoryStorage();
    const tabA = open(storage, 60_000_000);
    const tabB = open(storage, 60_000_000);
    tabA.getSnapshot();
    tabB.getSnapshot(); // both saw ₹10,00,000

    expect(buy(tabA, "a", 1)).toMatchObject({ ok: true });
    // tab B still shows the old balance but must not overspend
    expect(buy(tabB, "b", 1)).toMatchObject({ ok: false, error: expect.stringMatching(/more than your balance/) });

    const stored = open(storage).getSnapshot();
    expect(stored.balance).toBe(STARTING_BALANCE - 60_000_000);
    expect(stored.orders).toHaveLength(1);
  });

  it("shows the other tab's order after the storage event", () => {
    const storage = memoryStorage();
    const tabA = open(storage);
    const tabB = open(storage);
    tabA.getSnapshot();
    tabB.getSnapshot();
    const listener = vi.fn();
    tabB.subscribe(listener);

    buy(tabA, "a", 2);
    expect(tabB.getSnapshot().orders).toHaveLength(0);
    tabB.sync(ACCOUNT_KEY);

    expect(tabB.getSnapshot().orders).toHaveLength(1);
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it("keeps both tabs' orders when they trade before syncing", () => {
    const storage = memoryStorage();
    const tabA = open(storage);
    const tabB = open(storage);
    tabA.getSnapshot();
    tabB.getSnapshot();

    buy(tabA, "a", 1, "TCS");
    buy(tabB, "b", 1, "INFY");

    const stored = open(storage).getSnapshot();
    expect(stored.orders.map((o) => o.id)).toEqual(["a", "b"]);
    expect(stored.balance).toBe(STARTING_BALANCE - 200000);
  });

  it("treats the same order id from two tabs as one order", () => {
    const storage = memoryStorage();
    const tabA = open(storage);
    const tabB = open(storage);
    tabA.getSnapshot();
    tabB.getSnapshot();

    buy(tabA, "same", 1);
    buy(tabB, "same", 1);
    expect(open(storage).getSnapshot().orders).toHaveLength(1);
  });
});

describe("reset", () => {
  it("returns to the starting account and persists it", () => {
    const storage = memoryStorage();
    const store = open(storage);
    buy(store, "a", 3);
    store.reset();

    expect(store.getSnapshot()).toEqual({ balance: STARTING_BALANCE, holdings: [], orders: [] });
    expect(open(storage).getSnapshot()).toEqual(store.getSnapshot());
  });
});
