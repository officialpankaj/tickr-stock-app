import { useCallback, useMemo, useSyncExternalStore } from "react";
import { marketFeed } from "@/lib/market/feed";
import type { StockSymbol } from "@/lib/market/stocks";

/** Live quote for one stock; the component re-renders only when this symbol ticks. */
export const useQuote = (symbol: StockSymbol) => {
  const subscribe = useCallback((cb: () => void) => marketFeed.subscribe(symbol, cb), [symbol]);
  return useSyncExternalStore(
    subscribe,
    () => marketFeed.getQuote(symbol),
    () => marketFeed.getInitialQuote(symbol),
  );
};

/**
 * Live quotes for several stocks, in the order given. For a view that depends on all of them
 * together (e.g. a list sorted by P&L); it re-renders once per frame when any of them ticks.
 */
export const useQuotes = (symbols: readonly StockSymbol[]) => {
  const key = symbols.join(",");
  const list = useMemo(() => (key ? (key.split(",") as StockSymbol[]) : []), [key]);
  const subscribe = useCallback((cb: () => void) => marketFeed.subscribeMany(list, cb), [list]);
  return useSyncExternalStore(
    subscribe,
    () => marketFeed.getQuotes(list),
    () => marketFeed.getInitialQuotes(list),
  );
};

export const useFeedStats = () =>
  useSyncExternalStore(marketFeed.subscribeStats, marketFeed.getStats, marketFeed.getInitialStats);
