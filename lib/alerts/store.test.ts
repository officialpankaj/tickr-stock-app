import { describe, expect, it, vi } from "vitest";
import { ALERTS_KEY, AlertStore } from "@/lib/alerts/store";
import type { StockSymbol } from "@/lib/market/stocks";

const memoryStorage = () => {
  const map = new Map<string, string>();
  const calls = { get: 0, set: 0 };
  return {
    map,
    calls,
    getItem: (k: string) => (calls.get++, map.get(k) ?? null),
    setItem: (k: string, v: string) => (calls.set++, void map.set(k, v)),
  };
};

type Storage = ReturnType<typeof memoryStorage>;

const open = (storage: Storage, { price = 145230, now = 1_700_000_000_000, prefix = "id" } = {}) => {
  let n = 0;
  return new AlertStore({
    storage: () => storage,
    priceOf: () => price,
    now: () => now,
    newId: () => `${prefix}${++n}`,
  });
};

const above = (store: AlertStore, targetText: string, symbol: StockSymbol = "RELIANCE") =>
  store.create({ symbol, direction: "above", targetText });

describe("creating alerts", () => {
  it("saves a valid alert and restores it after a reload", () => {
    const storage = memoryStorage();
    const store = open(storage);
    const result = above(store, "1460");

    expect(result).toMatchObject({ ok: true, alert: { symbol: "RELIANCE", direction: "above", target: 146000 } });
    expect(open(storage).getSnapshot()).toEqual(store.getSnapshot());
    expect(open(storage).getSnapshot()).toHaveLength(1);
  });

  it("refuses an invalid target and saves nothing", () => {
    const storage = memoryStorage();
    const store = open(storage);
    for (const text of ["", "abc", "0", "-5", "1460.123", "1450" /* already passed */, "9999" /* out of range */]) {
      expect(above(store, text).ok).toBe(false);
    }
    expect(store.getSnapshot()).toEqual([]);
    expect(storage.calls.set).toBe(0);
  });

  it("checks the target against the price at the moment of saving", () => {
    let price = 145230;
    const store = new AlertStore({ storage: () => memoryStorage(), priceOf: () => price });
    price = 146500; // the price ran past the target while the form was open
    expect(above(store, "1460")).toEqual({ ok: false, error: "Must be above the current price ₹1,465.00" });
  });

  it("allows several alerts, including identical ones", () => {
    const store = open(memoryStorage());
    above(store, "1460");
    above(store, "1460");
    store.create({ symbol: "RELIANCE", direction: "below", targetText: "1440" });
    expect(store.getSnapshot().map((a) => a.id)).toEqual(["id1", "id2", "id3"]);
  });
});

describe("firing", () => {
  it("fires once when the price reaches the target, and records it", () => {
    const store = open(memoryStorage(), { now: 5000 });
    above(store, "1460");

    expect(store.evaluate("RELIANCE", 145900)).toEqual([]);
    const fired = store.evaluate("RELIANCE", 146005);
    expect(fired).toMatchObject([{ id: "id1", triggeredAt: 5000, triggeredPrice: 146005 }]);
    expect(store.evaluate("RELIANCE", 146100)).toEqual([]); // no repeat
    expect(store.evaluate("RELIANCE", 146005)).toEqual([]);
  });

  it("does not fire again after a reload", () => {
    const storage = memoryStorage();
    const first = open(storage);
    above(first, "1460");
    first.evaluate("RELIANCE", 146005);

    const reloaded = open(storage);
    expect(reloaded.getSnapshot()[0].triggeredAt).toBeDefined();
    expect(reloaded.evaluate("RELIANCE", 147000)).toEqual([]);
  });

  it("only fires for the stock that ticked", () => {
    const store = open(memoryStorage());
    above(store, "1460");
    expect(store.evaluate("TCS", 999999)).toEqual([]);
    expect(store.getSnapshot()[0].triggeredAt).toBeUndefined();
  });

  it("fires every alert a tick reaches, in a single write", () => {
    const storage = memoryStorage();
    const store = open(storage);
    above(store, "1460");
    above(store, "1460");
    above(store, "1455");
    above(store, "1500"); // not reached
    const writesBefore = storage.calls.set;

    const fired = store.evaluate("RELIANCE", 146005);

    expect(fired.map((a) => a.id)).toEqual(["id1", "id2", "id3"]);
    expect(storage.calls.set - writesBefore).toBe(1);
    expect(store.getSnapshot().filter((a) => a.triggeredAt === undefined)).toHaveLength(1);
  });

  it("fires a 'below' alert when the price falls to it", () => {
    const store = open(memoryStorage());
    store.create({ symbol: "RELIANCE", direction: "below", targetText: "1440" });
    expect(store.evaluate("RELIANCE", 144500)).toEqual([]);
    expect(store.evaluate("RELIANCE", 144000)).toHaveLength(1);
  });

  it("costs no storage access when nothing is reached", () => {
    const storage = memoryStorage();
    const store = open(storage);
    above(store, "1460");
    const reads = storage.calls.get;
    const writes = storage.calls.set;

    for (let i = 0; i < 1000; i++) store.evaluate("RELIANCE", 145000 + i);

    expect(storage.calls.get).toBe(reads);
    expect(storage.calls.set).toBe(writes);
  });

  it("notifies subscribers when an alert fires", () => {
    const store = open(memoryStorage());
    above(store, "1460");
    const listener = vi.fn();
    store.subscribe(listener);
    store.evaluate("RELIANCE", 145000);
    expect(listener).not.toHaveBeenCalled();
    store.evaluate("RELIANCE", 146005);
    expect(listener).toHaveBeenCalledTimes(1);
  });
});

describe("deleting", () => {
  it("removes an alert, and a deleted alert never fires", () => {
    const storage = memoryStorage();
    const store = open(storage);
    above(store, "1460");
    store.remove("id1");

    expect(store.evaluate("RELIANCE", 150000)).toEqual([]);
    expect(open(storage).getSnapshot()).toEqual([]);
  });

  it("does not fire in a tab that hasn't heard about the deletion yet", () => {
    const storage = memoryStorage();
    const tabA = open(storage, { prefix: "a" });
    const tabB = open(storage, { prefix: "b" });
    above(tabA, "1460");
    tabB.getSnapshot(); // B has the alert in memory
    tabB.sync(ALERTS_KEY);

    tabA.remove("a1");
    expect(tabB.getSnapshot()).toHaveLength(1); // B is stale
    expect(tabB.evaluate("RELIANCE", 146005)).toEqual([]);
    expect(open(storage).getSnapshot()).toEqual([]);
  });

  it("ignores an unknown id without writing", () => {
    const storage = memoryStorage();
    const store = open(storage);
    above(store, "1460");
    const writes = storage.calls.set;
    store.remove("nope");
    expect(storage.calls.set).toBe(writes);
  });
});

describe("two tabs", () => {
  it("fires an alert in only one of them when both see it reached", () => {
    const storage = memoryStorage();
    const tabA = open(storage, { prefix: "a", now: 1000 });
    const tabB = open(storage, { prefix: "b", now: 2000 });
    above(tabA, "1460");
    tabB.sync(ALERTS_KEY);
    tabB.getSnapshot();

    expect(tabA.evaluate("RELIANCE", 146005)).toHaveLength(1);
    expect(tabB.evaluate("RELIANCE", 146010)).toEqual([]); // B is stale, but re-reads and finds it fired

    const stored = open(storage).getSnapshot();
    expect(stored).toHaveLength(1);
    expect(stored[0]).toMatchObject({ triggeredAt: 1000, triggeredPrice: 146005 });
  });

  it("shows the other tab's new alert and its firing after the storage event", () => {
    const storage = memoryStorage();
    const tabA = open(storage, { prefix: "a" });
    const tabB = open(storage, { prefix: "b" });
    tabB.getSnapshot();
    const listener = vi.fn();
    tabB.subscribe(listener);

    above(tabA, "1460");
    expect(tabB.getSnapshot()).toHaveLength(0);
    tabB.sync(ALERTS_KEY);
    expect(tabB.getSnapshot()).toHaveLength(1);

    tabA.evaluate("RELIANCE", 146005);
    tabB.sync(ALERTS_KEY);
    expect(tabB.getSnapshot()[0].triggeredAt).toBeDefined();
    expect(listener).toHaveBeenCalledTimes(2);
  });

  it("keeps both tabs' new alerts when they create before syncing", () => {
    const storage = memoryStorage();
    const tabA = open(storage, { prefix: "a" });
    const tabB = open(storage, { prefix: "b" });
    tabA.getSnapshot();
    tabB.getSnapshot();
    above(tabA, "1460");
    above(tabB, "1470");
    expect(
      open(storage)
        .getSnapshot()
        .map((a) => a.id),
    ).toEqual(["a1", "b1"]);
  });
});

describe("stored data", () => {
  it("starts empty when nothing is stored or the data is corrupt", () => {
    const storage = memoryStorage();
    expect(open(storage).getSnapshot()).toEqual([]);
    storage.map.set(ALERTS_KEY, "{oops");
    expect(open(storage).getSnapshot()).toEqual([]);
    storage.map.set(ALERTS_KEY, '{"a":1}');
    expect(open(storage).getSnapshot()).toEqual([]);
  });

  it("drops malformed alerts but keeps the good ones", () => {
    const storage = memoryStorage();
    storage.map.set(
      ALERTS_KEY,
      JSON.stringify([
        { id: "good", symbol: "TCS", direction: "above", target: 100, createdAt: 1 },
        { id: "bad", symbol: "NOPE", direction: "above", target: 100, createdAt: 1 },
      ]),
    );
    expect(
      open(storage)
        .getSnapshot()
        .map((a) => a.id),
    ).toEqual(["good"]);
  });

  it("keeps working in memory when storage refuses writes", () => {
    const store = new AlertStore({
      storage: () => ({
        getItem: () => null,
        setItem: () => {
          throw new Error("quota");
        },
      }),
      priceOf: () => 145230,
      newId: (() => {
        let n = 0;
        return () => `m${++n}`;
      })(),
    });
    above(store, "1460");
    above(store, "1470");
    expect(store.getSnapshot()).toHaveLength(2);
    expect(store.evaluate("RELIANCE", 146005)).toHaveLength(1);
  });
});
