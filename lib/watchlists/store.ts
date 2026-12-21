import type { StockSymbol } from "@/lib/market/stocks";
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

export const STORAGE_KEY = "tickr:watchlists:v1";

type StorageLike = Pick<Storage, "getItem" | "setItem">;
type Options = { storage?: () => StorageLike | undefined; newId?: () => string };

const browserStorage = () => (typeof window === "undefined" ? undefined : window.localStorage);

/**
 * Watchlists, saved in localStorage, which is the source of truth.
 * Every edit re-reads storage first, so a change made in another tab is never overwritten;
 * the `storage` event tells this tab when another one wrote.
 */
export class WatchlistStore {
  // shortcut: two tabs editing at the same instant resolve as last-write-wins; fine for one user.
  private lists: Watchlist[] | null = null;
  private lastRaw: string | null | undefined; // the stored text `lists` was built from
  private memoryOnly = false; // storage refused a write: keep working in memory
  private readonly listeners = new Set<() => void>();
  private readonly storage: () => StorageLike | undefined;
  private readonly newId: () => string;

  constructor({ storage = browserStorage, newId = () => crypto.randomUUID() }: Options = {}) {
    this.storage = storage;
    this.newId = newId;
  }

  /** null until read on the client, so the server and first client render match. */
  getSnapshot = () => (this.lists ??= this.load());

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    if (this.listeners.size === 1 && typeof window !== "undefined") window.addEventListener("storage", this.onStorage);
    return () => {
      this.listeners.delete(listener);
      if (this.listeners.size === 0 && typeof window !== "undefined") {
        window.removeEventListener("storage", this.onStorage);
      }
    };
  };

  /** Re-reads storage after another tab wrote to `key` (null means storage was cleared). */
  sync = (key: string | null) => {
    if (key !== null && key !== STORAGE_KEY) return;
    const before = this.lists;
    this.lists = this.load();
    if (this.lists !== before) this.emit();
  };

  create = (name: string) => {
    const lists = this.load();
    const error = nameError(lists, name);
    if (error) return { ok: false, error } as const;
    const id = this.newId();
    this.commit(lists, createList(lists, id, name));
    return { ok: true, id } as const;
  };

  /** Returns an error message, or null when renamed. */
  rename = (id: string, name: string) => {
    const lists = this.load();
    const error = nameError(lists, name, id);
    if (!error) this.commit(lists, renameList(lists, id, name));
    return error;
  };

  remove = (id: string) => this.update((l) => deleteList(l, id));
  addSymbol = (id: string, symbol: StockSymbol) => this.update((l) => addSymbol(l, id, symbol));
  removeSymbol = (id: string, symbol: StockSymbol) => this.update((l) => removeSymbol(l, id, symbol));
  moveSymbol = (id: string, from: number, to: number) => this.update((l) => moveSymbol(l, id, from, to));

  private onStorage = (e: StorageEvent) => this.sync(e.key);

  private update(edit: (lists: Watchlist[]) => Watchlist[]) {
    const current = this.load();
    this.commit(current, edit(current));
  }

  private commit(current: Watchlist[], next: Watchlist[]) {
    if (next === current) {
      // nothing to save, but a fresh read may have changed what this tab shows
      if (this.lists !== current) {
        this.lists = current;
        this.emit();
      }
      return;
    }
    this.lists = next;
    this.lastRaw = JSON.stringify(next);
    try {
      this.storage()?.setItem(STORAGE_KEY, this.lastRaw);
    } catch {
      this.memoryOnly = true; // quota or blocked storage: this visit still works, it just won't persist
    }
    this.emit();
  }

  /** The stored lists; the seed when nothing was ever saved or the data is unusable. */
  private load(): Watchlist[] {
    if (this.memoryOnly && this.lists) return this.lists;

    let raw: string | null;
    try {
      raw = this.storage()?.getItem(STORAGE_KEY) ?? null;
    } catch {
      this.memoryOnly = true;
      return this.lists ?? seedLists();
    }
    if (this.lists && raw === this.lastRaw) return this.lists; // unchanged: keep the same array

    let parsed: Watchlist[] | null = null;
    try {
      parsed = raw === null ? null : sanitize(JSON.parse(raw));
    } catch {
      // corrupt JSON falls through to the seed
    }
    this.lastRaw = raw;
    return parsed ?? seedLists();
  }

  private emit() {
    this.listeners.forEach((l) => l());
  }
}

export const watchlistStore = new WatchlistStore();
