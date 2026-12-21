import type { StockSymbol } from "@/lib/market/stocks";
import { PersistedStore, type StorageSource } from "@/lib/storage/persistedStore";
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

type Options = { storage?: StorageSource; newId?: () => string };

export class WatchlistStore extends PersistedStore<Watchlist[]> {
  private readonly newId: () => string;

  constructor({ storage, newId = () => crypto.randomUUID() }: Options = {}) {
    super(STORAGE_KEY, storage);
    this.newId = newId;
  }

  protected seed() {
    return seedLists();
  }

  protected parse(raw: unknown) {
    return sanitize(raw);
  }

  create = (name: string) => {
    const lists = this.current();
    const error = nameError(lists, name);
    if (error) return { ok: false, error } as const;
    const id = this.newId();
    this.commit(lists, createList(lists, id, name));
    return { ok: true, id } as const;
  };

  /** Returns an error message, or null when renamed. */
  rename = (id: string, name: string) => {
    const lists = this.current();
    const error = nameError(lists, name, id);
    if (!error) this.commit(lists, renameList(lists, id, name));
    return error;
  };

  remove = (id: string) => this.update((l) => deleteList(l, id));
  addSymbol = (id: string, symbol: StockSymbol) => this.update((l) => addSymbol(l, id, symbol));
  removeSymbol = (id: string, symbol: StockSymbol) => this.update((l) => removeSymbol(l, id, symbol));
  moveSymbol = (id: string, from: number, to: number) => this.update((l) => moveSymbol(l, id, from, to));

  private update(edit: (lists: Watchlist[]) => Watchlist[]) {
    const current = this.current();
    this.commit(current, edit(current));
  }
}

export const watchlistStore = new WatchlistStore();
