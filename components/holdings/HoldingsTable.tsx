"use client";

import { useLayoutEffect, useMemo, useRef, useState, type FocusEvent } from "react";
import { ArrowDown, ArrowUp } from "lucide-react";
import HoldingsRow, { COLUMNS, ROW_HEIGHT } from "@/components/holdings/HoldingsRow";
import { applyOrder, type HoldingRow, type Sort, type SortKey } from "@/lib/holdings/model";
import type { StockSymbol } from "@/lib/market/stocks";

const HEADER = "text-[10px] font-semibold tracking-[.06em] text-mut uppercase";
const SLIDE_MS = 220;

/**
 * While the pointer or keyboard focus is in the rows, keep their order fixed (prices still update),
 * so a row can't slide away just before it's clicked. When they leave, rows move to the live order.
 */
const usePausedOrder = (rows: HoldingRow[]) => {
  const [frozen, setFrozen] = useState<StockSymbol[] | null>(null);
  const inside = useRef({ pointer: false, focus: false });

  const set = (patch: Partial<typeof inside.current>) => {
    inside.current = { ...inside.current, ...patch };
    const paused = inside.current.pointer || inside.current.focus;
    setFrozen((current) => (paused ? (current ?? rows.map((r) => r.symbol)) : null));
  };

  const shown = useMemo(() => (frozen ? applyOrder(rows, frozen) : rows), [rows, frozen]);

  return {
    shown,
    paused: frozen !== null,
    handlers: {
      onPointerEnter: () => set({ pointer: true }),
      onPointerLeave: () => set({ pointer: false }),
      onFocus: () => set({ focus: true }),
      onBlur: (e: FocusEvent<HTMLElement>) => {
        if (!e.currentTarget.contains(e.relatedTarget)) set({ focus: false });
      },
    },
  };
};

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

const HoldingsTable = ({ rows, sort, onSort }: Props) => {
  const { shown, paused, handlers } = usePausedOrder(rows);
  const rowsRef = useRef<HTMLDivElement>(null);
  const positions = useRef(new Map<string, number>());
  const orderKey = shown.map((r) => r.symbol).join(",");

  // Slide rows that changed place: start each at its old position and ease it into the new one.
  // Only transform is animated, and row height is fixed, so no measuring is needed.
  useLayoutEffect(() => {
    const next = new Map(orderKey.split(",").map((symbol, i) => [symbol, i]));
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      for (const el of Array.from(rowsRef.current?.children ?? []) as HTMLElement[]) {
        const from = positions.current.get(el.dataset.symbol ?? "");
        const to = next.get(el.dataset.symbol ?? "");
        if (from === undefined || to === undefined || from === to) continue;
        el.animate([{ transform: `translateY(${(from - to) * ROW_HEIGHT}px)` }, { transform: "none" }], {
          duration: SLIDE_MS,
          easing: "cubic-bezier(.2, .8, .2, 1)",
        });
      }
    }
    positions.current = next;
  }, [orderKey]);

  return (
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
      <div role="rowgroup" ref={rowsRef} {...handlers}>
        {shown.map((row) => (
          <HoldingsRow key={row.symbol} row={row} />
        ))}
      </div>
      {/* always takes up its line, so showing it never moves the rows */}
      <p
        aria-hidden={!paused}
        className={`mt-2 text-right text-[10.5px] text-mut transition-opacity ${paused ? "opacity-100" : "opacity-0"}`}
      >
        Order paused while you point at a row · prices still update
      </p>
    </div>
  );
};
export default HoldingsTable;
