"use client";

import { Popover } from "@base-ui/react/popover";
import { Check, Plus } from "lucide-react";
import { buttonClass } from "@/components/ui/Button";
import { quoteDisplay } from "@/components/market/quoteDisplay";
import { STOCKS, type Stock } from "@/lib/market/stocks";
import { useQuote } from "@/lib/market/useQuote";
import type { Watchlist } from "@/lib/watchlists/model";
import { watchlistStore } from "@/lib/watchlists/store";

// Live like every other price in the app: it reads the same feed.
const PickerItem = ({ stock, added, onAdd }: { stock: Stock; added: boolean; onAdd: () => void }) => {
  const { price, pct, tone } = quoteDisplay(useQuote(stock.symbol));

  return (
    <li>
      <button
        type="button"
        disabled={added}
        aria-label={`${added ? "Already added: " : "Add "}${stock.symbol}`}
        onClick={onAdd}
        className="grid w-full grid-cols-[minmax(0,1fr)_auto_16px] items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-left transition-colors hover:bg-panel2 disabled:cursor-default disabled:opacity-55 disabled:hover:bg-transparent"
      >
        <span className="min-w-0">
          <span className="font-tick text-[13px] font-bold tracking-[.03em]">{stock.symbol}</span>
          <span className="block truncate text-[10.5px] text-mut">{stock.name}</span>
        </span>
        <span className="text-right num text-[11.5px]">
          <span className="block font-semibold">{price}</span>
          <span className={tone}>{pct}</span>
        </span>
        {added ? (
          <Check size={14} className="text-up" aria-hidden />
        ) : (
          <Plus size={14} className="text-mut" aria-hidden />
        )}
      </button>
    </li>
  );
};

/** Opens a list of all 10 stocks; stays open so several can be added in a row. */
const StockPicker = ({ list, variant = "default" }: { list: Watchlist; variant?: "default" | "primary" }) => {
  const remaining = STOCKS.length - list.symbols.length;

  return (
    <Popover.Root>
      <Popover.Trigger className={buttonClass(variant)}>
        <Plus size={13} aria-hidden /> Add stock
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner sideOffset={6} align="end" className="z-50">
          <Popover.Popup className="w-[min(320px,calc(100vw-24px))] rounded-xl border border-line bg-panel p-1.5 shadow-[0_24px_60px_-20px_rgba(0,0,0,.7)] transition-[opacity,scale] duration-150 data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0">
            <Popover.Title className="px-2.5 pt-1.5 pb-1 text-[10px] font-semibold tracking-[.08em] text-mut uppercase">
              Add to {list.name}
            </Popover.Title>
            <ul className="max-h-[70vh] overflow-y-auto">
              {STOCKS.map((stock) => (
                <PickerItem
                  key={stock.symbol}
                  stock={stock}
                  added={list.symbols.includes(stock.symbol)}
                  onAdd={() => watchlistStore.addSymbol(list.id, stock.symbol)}
                />
              ))}
            </ul>
            {remaining === 0 && <p className="px-2.5 py-1.5 text-[11px] text-mut">All 10 stocks are in this list.</p>}
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
};
export default StockPicker;
