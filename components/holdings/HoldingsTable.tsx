"use client";

import { ArrowDown, ArrowUp } from "lucide-react";
import HoldingsRow, { COLUMNS } from "@/components/holdings/HoldingsRow";
import type { HoldingRow, Sort, SortKey } from "@/lib/holdings/model";

const HEADER = "text-[10px] font-semibold tracking-[.06em] text-mut uppercase";

type SortHeaderProps = {
  label: string;
  sortKey: SortKey;
  sort: Sort;
  onSort: (key: SortKey) => void;
  align: "left" | "right";
  className?: string;
};

const SortHeader = ({ label, sortKey, sort, onSort, align, className = "" }: SortHeaderProps) => {
  const active = sort.key === sortKey;
  const Arrow = sort.dir === "asc" ? ArrowUp : ArrowDown;

  return (
    <div
      role="columnheader"
      aria-sort={active ? (sort.dir === "asc" ? "ascending" : "descending") : "none"}
      className={`${HEADER} ${align === "right" ? "text-right" : "text-left"} ${className}`}
    >
      <button
        type="button"
        onClick={() => onSort(sortKey)}
        className={`inline-flex items-center gap-1 uppercase transition-colors hover:text-tx ${active ? "text-tx" : ""}`}
      >
        {/* the arrow sits on the outer side, so the label stays lined up with the numbers under it */}
        {align === "right" && <span className="w-[11px]">{active && <Arrow size={11} aria-hidden />}</span>}
        {label}
        {align === "left" && <span className="w-[11px]">{active && <Arrow size={11} aria-hidden />}</span>}
      </button>
    </div>
  );
};

type Props = { rows: HoldingRow[]; sort: Sort; onSort: (key: SortKey) => void };

const HoldingsTable = ({ rows, sort, onSort }: Props) => (
  <div role="table" aria-label="Holdings">
    <div role="row" className={`${COLUMNS} border-b border-line pb-1`}>
      <SortHeader label="Symbol" sortKey="symbol" sort={sort} onSort={onSort} align="left" />
      <div role="columnheader" className={`${HEADER} text-right max-sm:hidden`}>
        Qty
      </div>
      <div role="columnheader" className={`${HEADER} text-right max-lg:hidden`}>
        Avg cost
      </div>
      <div role="columnheader" className={`${HEADER} text-right max-lg:hidden`}>
        Invested
      </div>
      <div role="columnheader" className={`${HEADER} text-right`}>
        LTP ₹
      </div>
      <SortHeader label="Value" sortKey="value" sort={sort} onSort={onSort} align="right" className="max-sm:hidden" />
      <SortHeader label="P&L ₹ / %" sortKey="pnl" sort={sort} onSort={onSort} align="right" className="col-span-2" />
    </div>
    <div role="rowgroup">
      {rows.map((row) => (
        <HoldingsRow key={row.symbol} row={row} />
      ))}
    </div>
  </div>
);
export default HoldingsTable;
