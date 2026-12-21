"use client";

import { useId, useState } from "react";
import { Dialog } from "@base-ui/react/dialog";
import { X } from "lucide-react";
import { quoteDisplay } from "@/components/market/quoteDisplay";
import QuantityField from "@/components/ticket/QuantityField";
import SideToggle from "@/components/ticket/SideToggle";
import { averageCost, checkOrder, MAX_QUANTITY, parseQuantity, type Side } from "@/lib/account/model";
import { useAccount } from "@/lib/account/useAccount";
import { formatMoney } from "@/lib/market/money";
import { STOCK_BY_SYMBOL, type StockSymbol } from "@/lib/market/stocks";
import { useQuote } from "@/lib/market/useQuote";

const LABEL = "text-[10px] font-semibold tracking-[.08em] text-mut uppercase";

const Row = ({ label, children }: { label: string; children: React.ReactNode }) => (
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
  const errorId = useId();
  const [side, setSide] = useState<Side>(initialSide);
  const [qtyText, setQtyText] = useState("1");

  const { price, pct, tone, flash } = quoteDisplay(quote);
  const parsed = parseQuantity(qtyText);
  // Live check against the current price; the store checks again at the moment of submit.
  const error = !parsed.ok ? parsed.error : account ? checkOrder(account, symbol, side, parsed.qty, quote.ltp) : null;
  const value = parsed.ok ? parsed.qty * quote.ltp : null;
  const holding = account?.holdings.find((h) => h.symbol === symbol);

  const step = (delta: 1 | -1) => {
    const base = parsed.ok ? parsed.qty : 0;
    setQtyText(String(Math.min(MAX_QUANTITY, Math.max(1, base + delta))));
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

      <div className="mt-3 grid gap-3">
        <SideToggle value={side} onChange={setSide} />

        <div className="flex items-baseline justify-between border-t border-line pt-2.5">
          <span className={LABEL}>Last price</span>
          <span className="flex items-baseline gap-2 num">
            <b key={quote.seq} className={`text-[17px] font-semibold ${flash ?? ""}`}>
              ₹{price}
            </b>
            <span className={`text-[13px] ${tone}`}>{pct}</span>
          </span>
        </div>

        <QuantityField value={qtyText} onChange={setQtyText} onStep={step} error={error} errorId={errorId} />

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
      </div>
    </>
  );
};
export default TicketForm;
