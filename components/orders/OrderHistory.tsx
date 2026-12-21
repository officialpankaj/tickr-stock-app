"use client";

import { useState, type MouseEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { RotateCcw } from "lucide-react";
import Button, { buttonClass } from "@/components/ui/Button";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import Panel from "@/components/ui/Panel";
import { formatOrderTimeShort } from "@/lib/account/format";
import { STARTING_BALANCE } from "@/lib/account/model";
import { accountStore } from "@/lib/account/store";
import { useAccount } from "@/lib/account/useAccount";
import { formatMoney } from "@/lib/market/money";

const Skeleton = () => (
  <Panel aria-busy="true" aria-label="Loading orders">
    <div className="grid gap-2">
      {Array.from({ length: 5 }, (_, i) => (
        <div key={i} className="h-7 animate-pulse rounded bg-line/50" />
      ))}
    </div>
  </Panel>
);

const OrderHistory = () => {
  const account = useAccount();
  const router = useRouter();
  const [confirmReset, setConfirmReset] = useState(false);

  if (!account) return <Skeleton />;

  const orders = [...account.orders].reverse(); // stored oldest first; show newest first
  const open = (id: string) => (e: MouseEvent) => {
    if (!(e.target as HTMLElement).closest("a")) router.push(`/orders/${id}`); // links navigate themselves
  };

  return (
    <Panel
      heading="Order history"
      note={orders.length ? `${orders.length} ${orders.length === 1 ? "order" : "orders"} · newest first` : undefined}
      actions={
        <Button onClick={() => setConfirmReset(true)} disabled={orders.length === 0}>
          <RotateCcw size={13} aria-hidden /> Reset demo account
        </Button>
      }
    >
      {orders.length === 0 ? (
        <div className="grid justify-items-center gap-1 py-10 text-center">
          <p className="font-tick text-[14px] font-bold tracking-[.06em] uppercase">No orders yet</p>
          <p className="text-mut">Buy or sell a stock from a watchlist and it will show up here.</p>
          <Link href="/watchlists" className={`${buttonClass("primary")} mt-2`}>
            Go to watchlists
          </Link>
        </div>
      ) : (
        <table className="data-table">
          <thead>
            <tr>
              <th scope="col" className="text-left">
                Time
              </th>
              <th scope="col" className="text-left">
                Symbol
              </th>
              <th scope="col" className="text-left">
                Side
              </th>
              <th scope="col">Qty</th>
              <th scope="col" className="max-sm:hidden">
                Price ₹
              </th>
              <th scope="col">Value ₹</th>
            </tr>
          </thead>
          <tbody>
            {orders.map((o) => (
              <tr key={o.id} onClick={open(o.id)} className="cursor-pointer hover:bg-panel2">
                <td className="text-left num text-mut">
                  <Link href={`/orders/${o.id}`} className="hover:text-tx">
                    {formatOrderTimeShort(o.at)}
                  </Link>
                </td>
                <td className="text-left font-tick text-[13px] font-bold tracking-[.03em]">{o.symbol}</td>
                <td className="text-left">
                  <span
                    className={`rounded px-1.5 py-0.5 text-[10px] font-bold tracking-[.08em] uppercase ${o.side === "buy" ? "bg-up/15 text-up" : "bg-dn/15 text-dn"}`}
                  >
                    {o.side}
                  </span>
                </td>
                <td className="num">{o.qty}</td>
                <td className="num max-sm:hidden">{formatMoney(o.price, { symbol: false })}</td>
                <td className="num font-semibold">{formatMoney(o.value, { symbol: false })}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <ConfirmDialog
        open={confirmReset}
        onOpenChange={setConfirmReset}
        title="Reset demo account"
        description={`Your wallet goes back to ${formatMoney(STARTING_BALANCE)} and all holdings and order history are cleared. This can't be undone.`}
        confirmLabel="Reset"
        onConfirm={() => {
          accountStore.reset();
          setConfirmReset(false);
        }}
      />
    </Panel>
  );
};
export default OrderHistory;
