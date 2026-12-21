import { useSyncExternalStore } from "react";
import type { StockSymbol } from "@/lib/market/stocks";

// `symbol` is kept after closing so the dialog can finish its exit animation with its content intact.
type State = { open: boolean; symbol: StockSymbol | null };

let state: State = { open: false, symbol: null };
const listeners = new Set<() => void>();

const set = (next: State) => {
  state = next;
  listeners.forEach((l) => l());
};
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};

/** Opens the Buy/Sell ticket for a stock; call from any row (watchlist, holdings, ...). */
export const openTicket = (symbol: StockSymbol) => set({ open: true, symbol });
export const closeTicket = () => set({ ...state, open: false });

export const useTicket = () =>
  useSyncExternalStore(
    subscribe,
    () => state,
    () => state,
  );
