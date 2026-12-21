import { describe, expect, it, vi } from "vitest";
import { STORAGE_KEY, WatchlistStore } from "@/lib/watchlists/store";

const memoryStorage = () => {
  const map = new Map<string, string>();
  return { map, getItem: (k: string) => map.get(k) ?? null, setItem: (k: string, v: string) => void map.set(k, v) };
};

type Storage = ReturnType<typeof memoryStorage>;
const open = (storage: Storage, prefix = "id") => {
  let n = 0;
  return new WatchlistStore({ storage: () => storage, newId: () => `${prefix}${++n}` });
};

describe("first visit", () => {
  it("shows the seed list without writing anything", () => {
    const storage = memoryStorage();
    const lists = open(storage).getSnapshot();
    expect(lists).toHaveLength(1);
    expect(lists[0].symbols.length).toBeGreaterThan(0);
    expect(storage.map.size).toBe(0);
  });

  it("returns the same array until something changes", () => {
    const store = open(memoryStorage());
    expect(store.getSnapshot()).toBe(store.getSnapshot());
  });
});

describe("persistence", () => {
  it("restores lists and their stocks after a reload", () => {
    const storage = memoryStorage();
    const first = open(storage);
    const created = first.create("Banks");
    if (!created.ok) throw new Error("create failed");
    first.addSymbol(created.id, "SBIN");
    first.addSymbol(created.id, "HDFCBANK");
    first.moveSymbol(created.id, 1, 0);

    const reloaded = open(storage).getSnapshot();
    expect(reloaded.find((l) => l.id === created.id)).toEqual({
      id: created.id,
      name: "Banks",
      symbols: ["HDFCBANK", "SBIN"],
    });
  });

  it("keeps a removed stock removed", () => {
    const storage = memoryStorage();
    const store = open(storage);
    const [seed] = store.getSnapshot();
    store.removeSymbol(seed.id, "TCS");
    expect(open(storage).getSnapshot()[0].symbols).not.toContain("TCS");
  });

  it("does not bring the seed back after every list is deleted", () => {
    const storage = memoryStorage();
    const store = open(storage);
    for (const { id } of store.getSnapshot()) store.remove(id);
    expect(store.getSnapshot()).toEqual([]);
    expect(open(storage).getSnapshot()).toEqual([]);
  });

  it("falls back to the seed when the stored data is corrupt", () => {
    const storage = memoryStorage();
    storage.map.set(STORAGE_KEY, "{not json");
    expect(open(storage).getSnapshot()[0].name).toBe("Watchlist 1");
    storage.map.set(STORAGE_KEY, '{"a":1}');
    expect(open(storage).getSnapshot()[0].name).toBe("Watchlist 1");
  });

  it("drops unknown symbols from stored data", () => {
    const storage = memoryStorage();
    storage.map.set(STORAGE_KEY, JSON.stringify([{ id: "x", name: "Old", symbols: ["TCS", "GONE"] }]));
    expect(open(storage).getSnapshot()).toEqual([{ id: "x", name: "Old", symbols: ["TCS"] }]);
  });
});

describe("naming", () => {
  it("rejects bad names and reports why", () => {
    const store = open(memoryStorage());
    expect(store.create("  ")).toEqual({ ok: false, error: "Enter a name" });
    expect(store.create("watchlist 1")).toEqual({ ok: false, error: expect.stringMatching(/already exists/) });
    expect(store.getSnapshot()).toHaveLength(1);

    const [seed] = store.getSnapshot();
    expect(store.rename(seed.id, "x".repeat(40))).toMatch(/30 characters/);
    expect(store.rename(seed.id, "Tech")).toBeNull();
    expect(store.getSnapshot()[0].name).toBe("Tech");
  });
});

describe("two tabs", () => {
  it("shows a change made in the other tab after the storage event", () => {
    const storage = memoryStorage();
    const tabA = open(storage, "a");
    const tabB = open(storage, "b");
    tabA.getSnapshot();
    tabB.getSnapshot();
    const listener = vi.fn();
    tabB.subscribe(listener);

    const created = tabA.create("Energy");
    if (!created.ok) throw new Error("create failed");
    expect(tabB.getSnapshot()).toHaveLength(1); // not yet told

    tabB.sync(STORAGE_KEY);
    expect(tabB.getSnapshot().map((l) => l.name)).toEqual(["Watchlist 1", "Energy"]);
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it("ignores storage events for other keys", () => {
    const storage = memoryStorage();
    const tab = open(storage);
    const before = tab.getSnapshot();
    const listener = vi.fn();
    tab.subscribe(listener);
    tab.sync("something-else");
    expect(listener).not.toHaveBeenCalled();
    expect(tab.getSnapshot()).toBe(before);
  });

  it("keeps both tabs' edits when they edit before syncing", () => {
    const storage = memoryStorage();
    const tabA = open(storage, "a");
    const tabB = open(storage, "b");
    tabA.getSnapshot();
    tabB.getSnapshot();

    tabA.create("From A");
    tabB.create("From B"); // B hasn't synced, but re-reads storage before writing

    const names = open(storage)
      .getSnapshot()
      .map((l) => l.name);
    expect(names).toEqual(["Watchlist 1", "From A", "From B"]);
    expect(tabB.getSnapshot().map((l) => l.name)).toEqual(names);
  });

  it("a deleted list stays deleted in the other tab", () => {
    const storage = memoryStorage();
    const tabA = open(storage, "a");
    const tabB = open(storage, "b");
    const [seed] = tabA.getSnapshot();
    tabB.getSnapshot();

    tabA.remove(seed.id);
    tabB.addSymbol(seed.id, "SBIN"); // the list is gone, so this is a no-op
    expect(open(storage).getSnapshot()).toEqual([]);
  });
});

describe("storage that fails", () => {
  it("keeps working in memory when writes are refused", () => {
    const store = new WatchlistStore({
      storage: () => ({
        getItem: () => null,
        setItem: () => {
          throw new Error("quota");
        },
      }),
      newId: () => "n1",
    });
    store.create("Temp");
    store.create("More");
    expect(store.getSnapshot().map((l) => l.name)).toEqual(["Watchlist 1", "Temp", "More"]);
  });

  it("keeps working when storage can't be read at all", () => {
    const store = new WatchlistStore({
      storage: () => {
        throw new Error("blocked");
      },
      newId: () => "n1",
    });
    store.create("Temp");
    expect(store.getSnapshot().map((l) => l.name)).toEqual(["Watchlist 1", "Temp"]);
  });
});
