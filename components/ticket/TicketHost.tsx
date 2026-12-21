"use client";

import { Dialog } from "@base-ui/react/dialog";
import { X } from "lucide-react";
import { quoteDisplay } from "@/components/market/quoteDisplay";
import { STOCK_BY_SYMBOL, type StockSymbol } from "@/lib/market/stocks";
import { useQuote } from "@/lib/market/useQuote";
import { closeTicket, useTicket } from "@/lib/ticket/ticketStore";

const TicketBody = ({ symbol }: { symbol: StockSymbol }) => {
  const stock = STOCK_BY_SYMBOL[symbol];
  const quote = useQuote(symbol);
  const { price, pct, tone, flash } = quoteDisplay(quote);

  return (
    <>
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

      <div className="mt-3 flex items-baseline justify-between border-t border-line pt-2.5">
        <span className="text-[10px] font-semibold tracking-[.08em] text-mut uppercase">Last price</span>
        <span className="flex items-baseline gap-2 num">
          <b key={quote.seq} className={`text-[17px] font-semibold ${flash ?? ""}`}>
            ₹{price}
          </b>
          <span className={`text-[13px] ${tone}`}>{pct}</span>
        </span>
      </div>
    </>
  );
};

/** The Buy/Sell ticket, mounted once in the layout and opened with openTicket(symbol). */
const TicketHost = () => {
  const { open, symbol } = useTicket();

  return (
    <Dialog.Root open={open} onOpenChange={(next) => !next && closeTicket()}>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-40 bg-black/45 transition-opacity duration-150 data-ending-style:opacity-0 data-starting-style:opacity-0" />
        <Dialog.Popup className="fixed top-1/2 left-1/2 z-50 w-[min(420px,calc(100vw-32px))] -translate-1/2 rounded-[14px] border border-line bg-panel p-4 shadow-[0_24px_60px_-20px_rgba(0,0,0,.7)] transition-[opacity,scale] duration-150 data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0 max-sm:top-auto max-sm:bottom-0 max-sm:left-0 max-sm:w-full max-sm:translate-none max-sm:rounded-t-2xl max-sm:rounded-b-none">
          {symbol && <TicketBody symbol={symbol} />}
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
};
export default TicketHost;
