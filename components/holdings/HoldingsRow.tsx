"use client";

import { memo } from "react";
import { formatMoney, formatPct } from "@/lib/market/money";
import { STOCK_BY_SYMBOL } from "@/lib/market/stocks";
import { openTicket } from "@/lib/ticket/ticketStore";
import type { HoldingRow as Row } from "@/lib/holdings/model";

/** Fixed row height: lets reordering be animated from row positions alone, with no measuring. */
export const ROW_HEIGHT = 48;

/**
 * Column layout shared by the header and every row.
 * Narrower screens drop columns: average cost and invested first, then quantity and value.
 */
export const COLUMNS =
  "grid items-center gap-x-2 grid-cols-[minmax(0,1.3fr)_56px_92px_104px_92px_104px_104px_72px] max-lg:grid-cols-[minmax(0,1.3fr)_56px_92px_104px_104px_72px] max-sm:grid-cols-[minmax(0,1fr)_76px_78px_58px]";

const HoldingsRow = ({ row }: { row: Row }) => {
  const stock = STOCK_BY_SYMBOL[row.symbol];
  const tone = row.pnl > 0 ? "text-up" : row.pnl < 0 ? "text-dn" : "text-mut";
  const flash = row.seq === 0 ? undefined : row.dir > 0 ? "flash-up" : "flash-dn";

  return (
    <div
      role="row"
      data-symbol={row.symbol}
      onClick={() => openTicket(row.symbol)}
      style={{ height: ROW_HEIGHT }}
      className={`${COLUMNS} cursor-pointer border-b border-grid hover:bg-panel2`}
    >
      <div role="cell" className="min-w-0">
        <button type="button" aria-label={`Trade ${row.symbol}`} className="block max-w-full text-left">
          <span className="font-tick text-[13px] font-bold tracking-[.03em]">{row.symbol}</span>
          <span className="block truncate text-[10.5px] text-mut max-sm:hidden">{stock.name}</span>
          <span className="block truncate num text-[10.5px] text-mut sm:hidden">
            {row.qty} × {formatMoney(row.avgCost, { symbol: false })}
          </span>
        </button>
      </div>
      <div role="cell" className="text-right num max-sm:hidden">
        {row.qty}
      </div>
      <div role="cell" className="text-right num text-mut max-lg:hidden">
        {formatMoney(row.avgCost, { symbol: false })}
      </div>
      <div role="cell" className="text-right num text-mut max-lg:hidden">
        {formatMoney(row.invested, { symbol: false })}
      </div>
      <div role="cell" className="text-right num text-[12.5px] font-semibold">
        {/* a new key per tick restarts the CSS flash on just this cell */}
        <span key={row.seq} className={flash}>
          {formatMoney(row.ltp, { symbol: false })}
        </span>
      </div>
      <div role="cell" className="text-right num max-sm:hidden">
        {formatMoney(row.value, { symbol: false })}
      </div>
      <div role="cell" className={`text-right num ${tone}`}>
        {formatMoney(row.pnl, { symbol: false, sign: true })}
      </div>
      <div role="cell" className={`text-right num ${tone}`}>
        {formatPct(row.pnl, row.invested)}
      </div>
    </div>
  );
};

// A tick re-renders only the rows whose own numbers changed, not the whole list.
const unchanged = ({ row: a }: { row: Row }, { row: b }: { row: Row }) =>
  a.symbol === b.symbol && a.qty === b.qty && a.invested === b.invested && a.ltp === b.ltp;

export default memo(HoldingsRow, unchanged);
