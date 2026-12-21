"use client";

import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type Announcements,
  type DragEndEvent,
  type Modifier,
} from "@dnd-kit/core";
import { SortableContext, sortableKeyboardCoordinates, verticalListSortingStrategy } from "@dnd-kit/sortable";
import StockPicker from "@/components/watchlists/StockPicker";
import WatchlistRow, { COLUMNS } from "@/components/watchlists/WatchlistRow";
import { STOCK_BY_SYMBOL, type StockSymbol } from "@/lib/market/stocks";
import type { Watchlist } from "@/lib/watchlists/model";
import { watchlistStore } from "@/lib/watchlists/store";

const HEADER = "text-[10px] font-semibold tracking-[.06em] text-mut uppercase";

const lockToVertical: Modifier = ({ transform }) => ({ ...transform, x: 0 });

const INSTRUCTIONS =
  "To pick up a stock, press Space or Enter on its handle. Use the up and down arrow keys to move it, Space or Enter to drop it, and Escape to cancel.";

const WatchlistTable = ({ list }: { list: Watchlist }) => {
  const { symbols } = list;
  // A small distance keeps a plain click on the handle from starting a drag; the keyboard sensor covers no-mouse use.
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const place = (id: string | number) => `position ${symbols.indexOf(id as StockSymbol) + 1} of ${symbols.length}`;
  const announcements: Announcements = {
    onDragStart: ({ active }) => `Picked up ${active.id}, ${place(active.id)}.`,
    onDragOver: ({ active, over }) => (over ? `${active.id} moved to ${place(over.id)}.` : undefined),
    onDragEnd: ({ active, over }) => `${active.id} dropped at ${place(over?.id ?? active.id)}.`,
    onDragCancel: ({ active }) => `Move cancelled. ${active.id} is back at ${place(active.id)}.`,
  };

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return;
    watchlistStore.moveSymbol(
      list.id,
      symbols.indexOf(active.id as StockSymbol),
      symbols.indexOf(over.id as StockSymbol),
    );
  };

  if (symbols.length === 0) {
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
        <div role="columnheader">
          <span className="sr-only">Reorder</span>
        </div>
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
        <div role="columnheader">
          <span className="sr-only">Remove</span>
        </div>
      </div>
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        modifiers={[lockToVertical]}
        onDragEnd={onDragEnd}
        accessibility={{ announcements, screenReaderInstructions: { draggable: INSTRUCTIONS } }}
      >
        <SortableContext items={symbols} strategy={verticalListSortingStrategy}>
          <div role="rowgroup">
            {symbols.map((symbol) => (
              <WatchlistRow key={symbol} listId={list.id} stock={STOCK_BY_SYMBOL[symbol]} />
            ))}
          </div>
        </SortableContext>
      </DndContext>
    </div>
  );
};
export default WatchlistTable;
