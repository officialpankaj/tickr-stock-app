"use client";

import StockPicker from "@/components/watchlists/StockPicker";
import WatchlistRow, { COLUMNS } from "@/components/watchlists/WatchlistRow";
import { STOCK_BY_SYMBOL } from "@/lib/market/stocks";
import type { Watchlist } from "@/lib/watchlists/model";

const HEADER = "text-[10px] font-semibold tracking-[.06em] text-mut uppercase";

const WatchlistTable = ({ list }: { list: Watchlist }) => {
  if (list.symbols.length === 0) {
    return (
      <div className="grid justify-items-center gap-1 py-10 text-center">
        <p className="font-tick text-[14px] font-bold tracking-[.06em] uppercase">This watchlist is empty</p>
        <p className="text-mut">Add stocks to see their live prices here.</p>
        <div className="mt-2">
          <StockPicker list={list} variant="primary" />
        </div>
      </div>
    );
  }

  return (
    <div role="table" aria-label={`${list.name} prices`}>
      <div role="row" className={`${COLUMNS} border-b border-line pb-1`}>
        <div role="columnheader" className={`${HEADER} text-left`}>
          Symbol
        </div>
        <div role="columnheader" className={`${HEADER} text-right`}>
          LTP ₹
        </div>
        <div role="columnheader" className={`${HEADER} text-right max-sm:hidden`}>
          Change
        </div>
        <div role="columnheader" className={`${HEADER} text-right`}>
          Change %
        </div>
        <div role="columnheader" className="sr-only">
          Remove
        </div>
      </div>
      <div role="rowgroup">
        {list.symbols.map((symbol) => (
          <WatchlistRow key={symbol} listId={list.id} stock={STOCK_BY_SYMBOL[symbol]} />
        ))}
      </div>
    </div>
  );
};
export default WatchlistTable;
