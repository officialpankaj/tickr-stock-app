import { useSyncExternalStore } from "react";
import { accountStore } from "@/lib/account/store";

/** The wallet, holdings and orders, or null before they're read from storage on the client. */
export const useAccount = () => useSyncExternalStore(accountStore.subscribe, accountStore.getSnapshot, () => null);
