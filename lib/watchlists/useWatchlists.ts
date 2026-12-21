import { useSyncExternalStore } from "react";
import { watchlistStore } from "@/lib/watchlists/store";

/** All watchlists, or null before they're read from storage on the client. */
export const useWatchlists = () =>
  useSyncExternalStore(watchlistStore.subscribe, watchlistStore.getSnapshot, () => null);
