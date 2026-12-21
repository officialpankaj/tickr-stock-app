"use client";

import { X } from "lucide-react";
import IconButton from "@/components/ui/IconButton";
import { quoteDisplay } from "@/components/market/quoteDisplay";
import type { Stock } from "@/lib/market/stocks";
import { useQuote } from "@/lib/market/useQuote";
import { watchlistStore } from "@/lib/watchlists/store";

/** Column layout shared by the header and every row; the ₹ change column drops out on phones. */
export const COLUMNS =
  "grid grid-cols-[minmax(0,1fr)_96px_72px_72px_28px] items-center gap-x-2 max-sm:grid-cols-[minmax(0,1fr)_84px_68px_28px]";

// Subscribes to its own symbol, so a tick re-renders one row and a reorder never changes a price.
const WatchlistRow = ({ listId, stock }: { listId: string; stock: Stock }) => {
  const quote = useQuote(stock.symbol);
  const { price, change, pct, tone, flash } = quoteDisplay(quote);

  return (
    <div role="row" className={`${COLUMNS} border-b border-grid py-1.5 hover:bg-panel2`}>
      <div role="cell" className="min-w-0">
        <span className="font-tick text-[13px] font-bold tracking-[.03em]">{stock.symbol}</span>
        <span className="block truncate text-[10.5px] text-mut">{stock.name}</span>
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
      <div role="cell" className="grid justify-items-end">
        <IconButton label={`Remove ${stock.symbol}`} onClick={() => watchlistStore.removeSymbol(listId, stock.symbol)}>
          <X size={14} aria-hidden />
        </IconButton>
      </div>
    </div>
  );
};
export default WatchlistRow;
