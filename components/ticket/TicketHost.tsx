"use client";

import { Dialog } from "@base-ui/react/dialog";
import { QUANTITY_ID } from "@/components/ticket/QuantityField";
import TicketForm from "@/components/ticket/TicketForm";
import { closeTicket, useTicket } from "@/lib/ticket/ticketStore";

/** The Buy/Sell ticket, mounted once in the layout and opened with openTicket(symbol). */
const TicketHost = () => {
  const { open, symbol, side, session } = useTicket();

  return (
    <Dialog.Root open={open} onOpenChange={(next) => !next && closeTicket()}>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-40 bg-black/45 transition-opacity duration-150 data-ending-style:opacity-0 data-starting-style:opacity-0" />
        <Dialog.Popup
          initialFocus={() => document.getElementById(QUANTITY_ID)}
          className="fixed top-1/2 left-1/2 z-50 w-[min(420px,calc(100vw-32px))] -translate-1/2 overflow-hidden rounded-[14px] border border-line bg-panel p-4 pl-5 shadow-[0_24px_60px_-20px_rgba(0,0,0,.7)] transition-[opacity,scale] duration-150 data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0 max-sm:top-auto max-sm:bottom-0 max-sm:left-0 max-sm:w-full max-sm:translate-none max-sm:rounded-t-2xl max-sm:rounded-b-none"
        >
          {/* a new key per opening resets side and quantity */}
          {symbol && <TicketForm key={session} symbol={symbol} initialSide={side} />}
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
};
export default TicketHost;
