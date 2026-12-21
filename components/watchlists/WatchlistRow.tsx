"use client";

import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical, X } from "lucide-react";
import IconButton from "@/components/ui/IconButton";
import { quoteDisplay } from "@/components/market/quoteDisplay";
import type { Stock } from "@/lib/market/stocks";
import { useQuote } from "@/lib/market/useQuote";
import { openTicket } from "@/lib/ticket/ticketStore";
import { watchlistStore } from "@/lib/watchlists/store";

/** Column layout shared by the header and every row; the ₹ change column drops out on phones. */
export const COLUMNS =
  "grid grid-cols-[24px_minmax(0,1fr)_96px_72px_72px_28px] items-center gap-x-2 max-sm:grid-cols-[24px_minmax(0,1fr)_84px_68px_28px]";

// Subscribes to its own symbol, so a tick re-renders one row and a reorder never changes a price.
const WatchlistRow = ({ listId, stock }: { listId: string; stock: Stock }) => {
  const quote = useQuote(stock.symbol);
  const { price, change, pct, tone, flash } = quoteDisplay(quote);
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({
    id: stock.symbol,
  });

  return (
    <div
      ref={setNodeRef}
      role="row"
      onClick={() => openTicket(stock.symbol)}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={`${COLUMNS} relative cursor-pointer border-b border-grid py-1.5 hover:bg-panel2 ${isDragging ? "z-10 bg-panel2 shadow-[0_8px_24px_-8px_rgba(0,0,0,.6)]" : ""}`}
    >
      <div role="cell" onClick={(e) => e.stopPropagation()}>
        <button
          ref={setActivatorNodeRef}
          type="button"
          aria-label={`Reorder ${stock.symbol}`}
          title="Drag to reorder, or press Space and use the arrow keys"
          className="grid size-6 cursor-grab touch-none place-items-center rounded-md text-mut hover:text-tx active:cursor-grabbing"
          {...attributes}
          {...listeners}
        >
          <GripVertical size={14} aria-hidden />
        </button>
      </div>
      <div role="cell" className="min-w-0">
        <button type="button" aria-label={`Trade ${stock.symbol}`} className="block max-w-full text-left">
          <span className="font-tick text-[13px] font-bold tracking-[.03em]">{stock.symbol}</span>
          <span className="block truncate text-[10.5px] text-mut">{stock.name}</span>
        </button>
      </div>
      <div role="cell" className="text-right num text-[12.5px] font-semibold">
        <span key={quote.seq} className={flash}>
          {price}
        </span>
      </div>
      <div role="cell" className={`text-right num max-sm:hidden ${tone}`}>
        {change}
      </div>
      <div role="cell" className={`text-right num ${tone}`}>
        {pct}
      </div>
      <div role="cell" className="grid justify-items-end" onClick={(e) => e.stopPropagation()}>
        <IconButton label={`Remove ${stock.symbol}`} onClick={() => watchlistStore.removeSymbol(listId, stock.symbol)}>
          <X size={14} aria-hidden />
        </IconButton>
      </div>
    </div>
  );
};
export default WatchlistRow;
