import { describe, expect, it } from "vitest";
import {
  addSymbol,
  createList,
  deleteList,
  moveSymbol,
  nameError,
  removeSymbol,
  renameList,
  sanitize,
  seedLists,
  type Watchlist,
} from "@/lib/watchlists/model";

const lists = (): Watchlist[] => [
  { id: "a", name: "Tech", symbols: ["TCS", "INFY", "RELIANCE"] },
  { id: "b", name: "Banks", symbols: [] },
];

describe("nameError", () => {
  it("rejects empty, too long and duplicate names", () => {
    expect(nameError(lists(), "   ")).toBe("Enter a name");
    expect(nameError(lists(), "x".repeat(31))).toMatch(/30 characters/);
    expect(nameError(lists(), " tech ")).toMatch(/already exists/);
  });

  it("accepts a new name, and a list's own name when renaming it", () => {
    expect(nameError(lists(), "Energy")).toBeNull();
    expect(nameError(lists(), "x".repeat(30))).toBeNull();
    expect(nameError(lists(), "TECH", "a")).toBeNull();
  });
});

describe("list edits", () => {
  it("creates with a trimmed name, renames and deletes", () => {
    const created = createList(lists(), "c", "  Energy ");
    expect(created.at(-1)).toEqual({ id: "c", name: "Energy", symbols: [] });
    expect(renameList(lists(), "b", " Finance ")[1].name).toBe("Finance");
    expect(deleteList(lists(), "a").map((l) => l.id)).toEqual(["b"]);
  });

  it("does not mutate its input", () => {
    const before = lists();
    addSymbol(before, "b", "SBIN");
    moveSymbol(before, "a", 0, 2);
    removeSymbol(before, "a", "TCS");
    expect(before).toEqual(lists());
  });
});

describe("addSymbol / removeSymbol", () => {
  it("adds to the end and removes", () => {
    expect(addSymbol(lists(), "b", "SBIN")[1].symbols).toEqual(["SBIN"]);
    expect(removeSymbol(lists(), "a", "INFY")[0].symbols).toEqual(["TCS", "RELIANCE"]);
  });

  it("returns the same array when nothing changes", () => {
    const l = lists();
    expect(addSymbol(l, "a", "TCS")).toBe(l); // already there
    expect(addSymbol(l, "zzz", "TCS")).toBe(l); // no such list
    expect(removeSymbol(l, "a", "SBIN")).toBe(l); // not in the list
  });

  it("lets the same stock live in two lists", () => {
    const both = addSymbol(lists(), "b", "TCS");
    expect(both[0].symbols).toContain("TCS");
    expect(both[1].symbols).toContain("TCS");
  });
});

describe("moveSymbol", () => {
  it("moves down and up", () => {
    expect(moveSymbol(lists(), "a", 0, 2)[0].symbols).toEqual(["INFY", "RELIANCE", "TCS"]);
    expect(moveSymbol(lists(), "a", 2, 0)[0].symbols).toEqual(["RELIANCE", "TCS", "INFY"]);
  });

  it("ignores no-ops and out-of-range indexes", () => {
    const l = lists();
    expect(moveSymbol(l, "a", 1, 1)).toBe(l);
    expect(moveSymbol(l, "a", -1, 1)).toBe(l);
    expect(moveSymbol(l, "a", 0, 3)).toBe(l);
    expect(moveSymbol(l, "b", 0, 0)).toBe(l);
    expect(moveSymbol(l, "zzz", 0, 1)).toBe(l);
  });
});

describe("sanitize", () => {
  it("returns null unless the data is an array", () => {
    expect(sanitize(null)).toBeNull();
    expect(sanitize({})).toBeNull();
    expect(sanitize("oops")).toBeNull();
  });

  it("keeps valid lists as they are", () => {
    expect(sanitize(lists())).toEqual(lists());
    expect(sanitize([])).toEqual([]);
  });

  it("drops unknown or repeated symbols and fixes names", () => {
    const out = sanitize([{ id: "a", name: "  Mine  ", symbols: ["TCS", "NOPE", "TCS", 42, "SBIN"] }]);
    expect(out).toEqual([{ id: "a", name: "Mine", symbols: ["TCS", "SBIN"] }]);
    expect(sanitize([{ id: "a", name: "x".repeat(50), symbols: [] }])![0].name).toHaveLength(30);
  });

  it("skips malformed entries and repeated ids", () => {
    const out = sanitize([
      null,
      "x",
      { id: "", name: "No id", symbols: [] },
      { id: "a", name: "   ", symbols: [] },
      { id: "a", name: "Keep", symbols: "TCS" },
      { id: "a", name: "Repeat id", symbols: [] },
    ]);
    expect(out).toEqual([{ id: "a", name: "Keep", symbols: [] }]);
  });
});

describe("seedLists", () => {
  it("is one list of known stocks", () => {
    const seed = seedLists();
    expect(seed).toHaveLength(1);
    expect(sanitize(seed)).toEqual(seed);
  });
});
