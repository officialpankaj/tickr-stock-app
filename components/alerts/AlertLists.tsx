"use client";

import { Trash2 } from "lucide-react";
import { quoteDisplay } from "@/components/market/quoteDisplay";
import IconButton from "@/components/ui/IconButton";
import Panel from "@/components/ui/Panel";
import { formatOrderTimeShort as formatTime } from "@/lib/account/format";
import type { Alert } from "@/lib/alerts/model";
import { alertStore } from "@/lib/alerts/store";
import { formatMoney, formatPct } from "@/lib/market/money";
import { useQuote } from "@/lib/market/useQuote";

const Condition = ({ alert }: { alert: Alert }) => (
  <span className="inline-flex items-center gap-1.5">
    <span
      className={`rounded px-1.5 py-0.5 text-[10px] font-bold tracking-[.06em] uppercase ${alert.direction === "above" ? "bg-up/15 text-up" : "bg-dn/15 text-dn"}`}
    >
      {alert.direction}
    </span>
    <span className="num">{formatMoney(alert.target)}</span>
  </span>
);

const Delete = ({ alert }: { alert: Alert }) => (
  <IconButton label={`Delete ${alert.symbol} alert`} onClick={() => alertStore.remove(alert.id)}>
    <Trash2 size={14} aria-hidden />
  </IconButton>
);

const Empty = ({ title, children }: { title: string; children: string }) => (
  <div className="grid justify-items-center gap-1 py-8 text-center">
    <p className="font-tick text-[14px] font-bold tracking-[.06em] uppercase">{title}</p>
    <p className="text-mut">{children}</p>
  </div>
);

// Each row follows its own stock's price, so a tick re-renders one row.
const ActiveRow = ({ alert }: { alert: Alert }) => {
  const quote = useQuote(alert.symbol);
  const { price, flash } = quoteDisplay(quote);

  return (
    <tr className="hover:bg-panel2">
      <td className="font-tick text-[13px] font-bold tracking-[.03em]">{alert.symbol}</td>
      <td className="text-left">
        <Condition alert={alert} />
      </td>
      <td className="num font-semibold">
        <span key={quote.seq} className={flash}>
          {price}
        </span>
      </td>
      <td className="num text-mut max-sm:hidden">{formatPct(alert.target - quote.ltp, quote.ltp)}</td>
      <td className="w-9 text-right">
        <Delete alert={alert} />
      </td>
    </tr>
  );
};

export const ActiveAlerts = ({ alerts }: { alerts: Alert[] }) => (
  <Panel heading="Active alerts" note={alerts.length ? `${alerts.length} waiting` : undefined}>
    {alerts.length === 0 ? (
      <Empty title="No active alerts">Create one with the form and it will fire when the price reaches it.</Empty>
    ) : (
      <table className="data-table">
        <thead>
          <tr>
            <th scope="col">Stock</th>
            <th scope="col" className="text-left">
              Alert
            </th>
            <th scope="col">Now ₹</th>
            <th scope="col" className="max-sm:hidden">
              To target
            </th>
            <th scope="col">
              <span className="sr-only">Delete</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {alerts.map((alert) => (
            <ActiveRow key={alert.id} alert={alert} />
          ))}
        </tbody>
      </table>
    )}
  </Panel>
);

export const TriggeredAlerts = ({ alerts }: { alerts: Alert[] }) => (
  <Panel heading="Triggered alerts" note={alerts.length ? `${alerts.length} fired · latest first` : undefined}>
    {alerts.length === 0 ? (
      <Empty title="Nothing has fired yet">Alerts that reach their target are kept here.</Empty>
    ) : (
      <table className="data-table">
        <thead>
          <tr>
            <th scope="col">Stock</th>
            <th scope="col" className="text-left">
              Alert
            </th>
            <th scope="col">Price ₹</th>
            <th scope="col" className="max-sm:hidden">
              When
            </th>
            <th scope="col">
              <span className="sr-only">Delete</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {alerts.map((alert) => (
            <tr key={alert.id} className="hover:bg-panel2">
              <td className="font-tick text-[13px] font-bold tracking-[.03em]">{alert.symbol}</td>
              <td className="text-left">
                <Condition alert={alert} />
              </td>
              <td className="num font-semibold">
                {formatMoney(alert.triggeredPrice ?? alert.target, { symbol: false })}
              </td>
              <td className="num text-mut max-sm:hidden">{alert.triggeredAt ? formatTime(alert.triggeredAt) : "—"}</td>
              <td className="w-9 text-right">
                <Delete alert={alert} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    )}
  </Panel>
);
