"use client";

import { Toast } from "@base-ui/react/toast";
import { X } from "lucide-react";
import { buttonClass } from "@/components/ui/Button";
import { toastManager, type ToastData } from "@/lib/toast";

const ToastList = () => {
  const { toasts } = Toast.useToastManager<ToastData>();

  return toasts.map((toast) => (
    <Toast.Root
      key={toast.id}
      toast={toast}
      className="relative overflow-hidden rounded-xl border border-line bg-panel py-3 pr-9 pl-4 shadow-[0_16px_40px_-16px_rgba(0,0,0,.7)] transition-[opacity,translate] duration-200 data-ending-style:translate-y-2 data-ending-style:opacity-0 data-starting-style:translate-y-2 data-starting-style:opacity-0"
    >
      {/* direction colour, as a stripe down the left edge */}
      <span
        aria-hidden
        className={`absolute inset-y-0 left-0 w-[3px] ${toast.data?.direction === "below" ? "bg-dn" : "bg-up"}`}
      />
      <Toast.Content>
        <Toast.Title className="font-tick text-[13px] font-bold tracking-[.04em] uppercase" />
        <Toast.Description className="mt-0.5 num text-[12px] text-mut" />
        <Toast.Action className={`${buttonClass()} mt-2 px-2.5 py-1 text-[11.5px]`} />
      </Toast.Content>
      <Toast.Close
        aria-label="Dismiss"
        className="absolute top-2 right-2 grid size-6 place-items-center rounded-md text-mut hover:text-tx"
      >
        <X size={13} aria-hidden />
      </Toast.Close>
    </Toast.Root>
  ));
};

/**
 * Mounted once in the layout. Toasts stack in full, one under another, and the limit is high so that
 * alerts that fire together never hide one another; each dismisses itself after a few seconds.
 */
const ToastHost = () => (
  <Toast.Provider toastManager={toastManager} limit={50} timeout={8000}>
    <Toast.Portal>
      <Toast.Viewport className="fixed right-4 bottom-4 z-[60] flex w-[min(360px,calc(100vw-32px))] flex-col gap-2 max-sm:right-4 max-sm:left-4 max-sm:w-auto">
        <ToastList />
      </Toast.Viewport>
    </Toast.Portal>
  </Toast.Provider>
);
export default ToastHost;
