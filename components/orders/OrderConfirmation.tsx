"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { CircleCheck } from "lucide-react";
import Button, { buttonClass } from "@/components/ui/Button";
import Panel from "@/components/ui/Panel";
import { useAccount } from "@/lib/account/useAccount";
import { formatMoney } from "@/lib/market/money";
import { STOCK_BY_SYMBOL } from "@/lib/market/stocks";
import { openTicket } from "@/lib/ticket/ticketStore";

export const formatOrderTime = (at: number) =>
  new Date(at).toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });

const Row = ({ label, children }: { label: string; children: ReactNode }) => (
  <div className="flex items-baseline justify-between gap-4 border-b border-grid py-2 last:border-b-0">
    <dt className="text-mut">{label}</dt>
    <dd className="text-right num">{children}</dd>
  </div>
);

export const OrderSkeleton = () => (
  <Panel aria-busy="true" aria-label="Loading order" className="mx-auto max-w-xl">
    <div className="h-48 animate-pulse rounded-lg bg-line/50" />
  </Panel>
);

/** What a filled order looks like once placed; also reachable from the order history. */
const OrderConfirmation = () => {
  const { id } = useParams<{ id: string }>();
  const account = useAccount();

  if (!account) return <OrderSkeleton />;

  const order = account.orders.find((o) => o.id === id);
  if (!order) {
    return (
      <Panel className="mx-auto grid max-w-xl justify-items-center gap-2 py-10 text-center">
        <p className="font-tick text-[15px] font-bold tracking-[.06em] uppercase">Order not found</p>
        <p className="text-mut">It may have been cleared when the demo account was reset.</p>
        <Link href="/orders" className={`${buttonClass()} mt-2`}>
          View all orders
        </Link>
      </Panel>
    );
  }

  const stock = STOCK_BY_SYMBOL[order.symbol];
  const buy = order.side === "buy";

  return (
    <Panel className="relative mx-auto max-w-xl overflow-hidden pl-5">
      <span aria-hidden className={`absolute inset-y-0 left-0 w-[3px] ${buy ? "bg-up" : "bg-dn"}`} />

      <div className="flex items-center gap-3">
        <CircleCheck size={28} className={buy ? "text-up" : "text-dn"} aria-hidden />
        <div>
          <h2 className="font-tick text-[17px] font-bold tracking-[.06em] uppercase">Order executed</h2>
          <p className="text-[12px] text-mut">
            {buy ? "Bought" : "Sold"} {order.qty} × {order.symbol} at ₹{formatMoney(order.price, { symbol: false })}
          </p>
        </div>
      </div>

      <dl className="mt-4 text-[12.5px]">
        <Row label="Stock">
          <span className="font-sans">{stock.name}</span> <b>{order.symbol}</b>
        </Row>
        <Row label="Side">
          <b className={buy ? "text-up" : "text-dn"}>{buy ? "BUY" : "SELL"}</b>
        </Row>
        <Row label="Quantity">{order.qty}</Row>
        <Row label="Executed price">{formatMoney(order.price)}</Row>
        <Row label="Order value">
          <b className="text-[14px]">{formatMoney(order.value)}</b>
        </Row>
        <Row label="Wallet balance after">{formatMoney(order.balanceAfter)}</Row>
        <Row label={`${order.symbol} held after`}>
          {order.heldAfter} {order.heldAfter === 1 ? "share" : "shares"}
        </Row>
        <Row label="Placed at">{formatOrderTime(order.at)}</Row>
        <Row label="Order ID">
          <span title={order.id} className="text-mut">
            {order.id.slice(0, 8)}
          </span>
        </Row>
      </dl>

      <div className="mt-4 flex flex-wrap gap-2">
        <Link href="/orders" className={buttonClass("primary")}>
          View all orders
        </Link>
        <Button onClick={() => openTicket(order.symbol)}>Trade {order.symbol} again</Button>
      </div>
    </Panel>
  );
};
export default OrderConfirmation;
