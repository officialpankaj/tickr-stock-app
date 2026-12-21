import { useSyncExternalStore } from "react";
import type { Side } from "@/lib/account/model";
import type { StockSymbol } from "@/lib/market/stocks";

// `symbol` is kept after closing so the dialog can finish its exit animation with its content intact.
// `session` changes on every open, so each opening starts with a fresh form.
type State = { open: boolean; symbol: StockSymbol | null; side: Side; session: number };

let state: State = { open: false, symbol: null, side: "buy", session: 0 };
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
export const openTicket = (symbol: StockSymbol, side: Side = "buy") =>
  set({ open: true, symbol, side, session: state.session + 1 });
export const closeTicket = () => set({ ...state, open: false });

export const useTicket = () =>
  useSyncExternalStore(
    subscribe,
    () => state,
    () => state,
  );
