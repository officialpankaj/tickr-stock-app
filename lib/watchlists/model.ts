import { STOCKS, type StockSymbol } from "@/lib/market/stocks";

export type Watchlist = { id: string; name: string; symbols: StockSymbol[] };

export const MAX_NAME_LENGTH = 30;
export const SEED_ID = "default";

const KNOWN_SYMBOLS = new Set<string>(STOCKS.map((s) => s.symbol));

/** What a first-time visitor sees, so the page opens on live data. */
export const seedLists = (): Watchlist[] => [
  { id: SEED_ID, name: "Watchlist 1", symbols: ["RELIANCE", "TCS", "INFY", "HDFCBANK", "ITC"] },
];

/** Why `name` can't be used, or null. Names are trimmed and unique ignoring case. */
export const nameError = (lists: readonly Watchlist[], name: string, exceptId?: string) => {
  const clean = name.trim();
  if (!clean) return "Enter a name";
  if (clean.length > MAX_NAME_LENGTH) return `Use ${MAX_NAME_LENGTH} characters or fewer`;
  if (lists.some((l) => l.id !== exceptId && l.name.toLowerCase() === clean.toLowerCase())) {
    return "A watchlist with this name already exists";
  }
  return null;
};

// The functions below return the same array when nothing changes, so callers can skip a write.

export const createList = (lists: Watchlist[], id: string, name: string): Watchlist[] => [
  ...lists,
  { id, name: name.trim(), symbols: [] },
];

export const renameList = (lists: Watchlist[], id: string, name: string): Watchlist[] =>
  lists.map((l) => (l.id === id ? { ...l, name: name.trim() } : l));

export const deleteList = (lists: Watchlist[], id: string): Watchlist[] => lists.filter((l) => l.id !== id);

export const addSymbol = (lists: Watchlist[], id: string, symbol: StockSymbol): Watchlist[] => {
  const list = lists.find((l) => l.id === id);
  if (!list || list.symbols.includes(symbol)) return lists;
  return lists.map((l) => (l === list ? { ...l, symbols: [...l.symbols, symbol] } : l));
};

export const removeSymbol = (lists: Watchlist[], id: string, symbol: StockSymbol): Watchlist[] => {
  const list = lists.find((l) => l.id === id);
  if (!list || !list.symbols.includes(symbol)) return lists;
  return lists.map((l) => (l === list ? { ...l, symbols: l.symbols.filter((s) => s !== symbol) } : l));
};

export const moveSymbol = (lists: Watchlist[], id: string, from: number, to: number): Watchlist[] => {
  const list = lists.find((l) => l.id === id);
  const last = (list?.symbols.length ?? 0) - 1;
  if (!list || from === to || from < 0 || to < 0 || from > last || to > last) return lists;
  const symbols = [...list.symbols];
  symbols.splice(to, 0, ...symbols.splice(from, 1));
  return lists.map((l) => (l === list ? { ...l, symbols } : l));
};

/** Turns stored JSON into valid lists; returns null when it isn't a list at all. */
export const sanitize = (raw: unknown): Watchlist[] | null => {
  if (!Array.isArray(raw)) return null;

  const ids = new Set<string>();
  const lists: Watchlist[] = [];
  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const { id, name, symbols } = item as Record<string, unknown>;
    if (typeof id !== "string" || !id || ids.has(id) || typeof name !== "string") continue;

    const clean = name.trim().slice(0, MAX_NAME_LENGTH);
    if (!clean) continue;

    const valid = Array.isArray(symbols)
      ? [...new Set(symbols)].filter((s): s is StockSymbol => typeof s === "string" && KNOWN_SYMBOLS.has(s))
      : [];
    ids.add(id);
    lists.push({ id, name: clean, symbols: valid });
  }
  return lists;
};
