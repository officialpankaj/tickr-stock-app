"use client";

import { useId, useRef, useState, type FormEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Dialog } from "@base-ui/react/dialog";
import { X } from "lucide-react";
import { quoteDisplay } from "@/components/market/quoteDisplay";
import QuantityField from "@/components/ticket/QuantityField";
import SideToggle from "@/components/ticket/SideToggle";
import Button from "@/components/ui/Button";
import { averageCost, checkOrder, MAX_QUANTITY, parseQuantity, type Side } from "@/lib/account/model";
import { accountStore } from "@/lib/account/store";
import { useAccount } from "@/lib/account/useAccount";
import { formatMoney } from "@/lib/market/money";
import { STOCK_BY_SYMBOL, type StockSymbol } from "@/lib/market/stocks";
import { useQuote } from "@/lib/market/useQuote";
import { closeTicket } from "@/lib/ticket/ticketStore";

const LABEL = "text-[10px] font-semibold tracking-[.08em] text-mut uppercase";

const Row = ({ label, children }: { label: string; children: ReactNode }) => (
  <div className="flex items-baseline justify-between gap-3">
    <dt className="text-mut">{label}</dt>
    <dd className="text-right num">{children}</dd>
  </div>
);

/** Side, quantity, live price and order value for one stock; the stock is fixed when the ticket opens. */
const TicketForm = ({ symbol, initialSide }: { symbol: StockSymbol; initialSide: Side }) => {
  const stock = STOCK_BY_SYMBOL[symbol];
  const quote = useQuote(symbol);
  const account = useAccount();
  const router = useRouter();
  const errorId = useId();
  const [side, setSide] = useState<Side>(initialSide);
  const [qtyText, setQtyText] = useState("1");
  const [submitError, setSubmitError] = useState<string | null>(null);
  // One id per opening: even if a submit slips through twice, the store places a single order.
  const [orderId] = useState(() => crypto.randomUUID());
  const submitted = useRef(false);

  const { price, pct, tone, flash } = quoteDisplay(quote);
  const parsed = parseQuantity(qtyText);
  // Live check against the current price; the store checks again at the moment of submit.
  const liveError = !parsed.ok
    ? parsed.error
    : account
      ? checkOrder(account, symbol, side, parsed.qty, quote.ltp)
      : null;
  const error = submitError ?? liveError;
  const value = parsed.ok ? parsed.qty * quote.ltp : null;
  const holding = account?.holdings.find((h) => h.symbol === symbol);

  const changeSide = (next: Side) => {
    setSide(next);
    setSubmitError(null);
  };
  const changeQty = (next: string) => {
    setQtyText(next);
    setSubmitError(null);
  };
  const step = (delta: 1 | -1) => {
    const base = parsed.ok ? parsed.qty : 0;
    changeQty(String(Math.min(MAX_QUANTITY, Math.max(1, base + delta))));
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (submitted.current || !parsed.ok || liveError) return;
    submitted.current = true; // a second click before the dialog closes is ignored

    const result = accountStore.place({ id: orderId, symbol, side, qty: parsed.qty });
    if (!result.ok) {
      submitted.current = false; // blocked (e.g. the price moved): the user can adjust and retry
      setSubmitError(result.error);
      return;
    }
    closeTicket();
    router.push(`/orders/${result.order.id}`);
  };

  return (
    <>
      {/* side colour, as a stripe down the left edge */}
      <span aria-hidden className={`absolute inset-y-0 left-0 w-[3px] ${side === "buy" ? "bg-up" : "bg-dn"}`} />

      <header className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <Dialog.Title className="font-tick text-[19px] font-bold tracking-[.03em]">{stock.symbol}</Dialog.Title>
          <Dialog.Description className="text-[11px] text-mut">{stock.name}</Dialog.Description>
        </div>
        <Dialog.Close
          aria-label="Close"
          className="grid size-7 place-items-center rounded-[7px] border border-line bg-panel2 text-tx hover:border-mut"
        >
          <X size={14} aria-hidden />
        </Dialog.Close>
      </header>

      <form onSubmit={submit} noValidate className="mt-3 grid gap-3">
        <SideToggle value={side} onChange={changeSide} />

        <div className="flex items-baseline justify-between border-t border-line pt-2.5">
          <span className={LABEL}>Last price</span>
          <span className="flex items-baseline gap-2 num">
            <b key={quote.seq} className={`text-[17px] font-semibold ${flash ?? ""}`}>
              ₹{price}
            </b>
            <span className={`text-[13px] ${tone}`}>{pct}</span>
          </span>
        </div>

        <QuantityField value={qtyText} onChange={changeQty} onStep={step} error={error} errorId={errorId} />

        {error && (
          <p id={errorId} role="alert" className="-mt-1 text-[11.5px] text-dn">
            {error}
          </p>
        )}

        <dl className="grid gap-1.5 border-t border-line pt-2.5 text-[12px]">
          <Row label="Order value">
            <b className="text-[13px]">{value === null ? "—" : formatMoney(value)}</b>
          </Row>
          <Row label="Wallet balance">{account ? formatMoney(account.balance) : "—"}</Row>
          <Row label="You hold">
            {holding ? (
              <>
                {holding.qty} {holding.qty === 1 ? "share" : "shares"}
                <span className="text-mut"> · avg {formatMoney(averageCost(holding))}</span>
              </>
            ) : (
              <span className="text-mut">none</span>
            )}
          </Row>
        </dl>

        <Button
          type="submit"
          variant={side === "buy" ? "primary" : "danger"}
          disabled={!parsed.ok || liveError !== null || account === null}
          className="w-full justify-center py-2.5"
        >
          {side === "buy" ? "Buy" : "Sell"} {symbol}
        </Button>
        <p className="-mt-1 text-center text-[10.5px] text-mut">
          Market order · fills at the live price when you submit
        </p>
      </form>
    </>
  );
};
export default TicketForm;
