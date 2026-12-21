import { useSyncExternalStore } from "react";
import { alertStore } from "@/lib/alerts/store";

/** All alerts, or null before they're read from storage on the client. */
export const useAlerts = () => useSyncExternalStore(alertStore.subscribe, alertStore.getSnapshot, () => null);
