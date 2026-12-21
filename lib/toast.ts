import { Toast } from "@base-ui/react/toast";
import type { Direction } from "@/lib/alerts/model";

/** Extra data a toast carries, used to colour it. */
export type ToastData = { direction?: Direction };

/** Lets plain code (the alert watcher) show toasts without being a React component. */
export const toastManager = Toast.createToastManager<ToastData>();
