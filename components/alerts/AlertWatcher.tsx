"use client";

import { useEffect } from "react";
import type { Alert } from "@/lib/alerts/model";
import { alertStore } from "@/lib/alerts/store";
import { marketFeed } from "@/lib/market/feed";
import { formatMoney } from "@/lib/market/money";
import { toastManager } from "@/lib/toast";
import { openTicket } from "@/lib/ticket/ticketStore";

const showToast = (alert: Alert) => {
  const id: string = toastManager.add({
    title: `${alert.symbol} alert`,
    description: `Crossed ${alert.direction} ${formatMoney(alert.target)} · now ${formatMoney(alert.triggeredPrice ?? alert.target)}`,
    data: { direction: alert.direction },
    actionProps: {
      children: `Trade ${alert.symbol}`,
      onClick: () => {
        openTicket(alert.symbol);
        toastManager.close(id);
      },
    },
  });
};

/**
 * Mounted once in the layout, so alerts fire on every page. It checks every single tick (not
 * the per-frame updates the UI gets), so a price that crosses a target and comes back within one
 * frame is still caught. Alerts that fire on the same tick each get their own toast.
 */
const AlertWatcher = () => {
  useEffect(
    () =>
      marketFeed.subscribeTicks(({ symbol, ltp }) => {
        for (const alert of alertStore.evaluate(symbol, ltp)) showToast(alert);
      }),
    [],
  );
  return null;
};
export default AlertWatcher;
