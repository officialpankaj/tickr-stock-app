import { useCallback, useSyncExternalStore } from "react";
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

export const useFeedStats = () =>
  useSyncExternalStore(marketFeed.subscribeStats, marketFeed.getStats, marketFeed.getInitialStats);
