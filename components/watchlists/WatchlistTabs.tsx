"use client";

import type { KeyboardEvent } from "react";
import { Plus } from "lucide-react";
import Button from "@/components/ui/Button";
import NameInput from "@/components/watchlists/NameInput";
import type { Watchlist } from "@/lib/watchlists/model";

export type Editing = { kind: "new" } | { kind: "rename"; id: string } | null;

type Props = {
  lists: Watchlist[];
  activeId: string;
  editing: Editing;
  onSelect: (id: string) => void;
  onStartNew: () => void;
  onStartRename: (id: string) => void;
  /** Saves the name being typed (new or rename); returns an error message or null. */
  onSubmitName: (name: string) => string | null;
  onCancelEdit: () => void;
};

export const tabId = (id: string) => `watchlist-tab-${id}`;
export const PANEL_ID = "watchlist-panel";

const WatchlistTabs = ({
  lists,
  activeId,
  editing,
  onSelect,
  onStartNew,
  onStartRename,
  onSubmitName,
  onCancelEdit,
}: Props) => {
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.target instanceof HTMLInputElement) return;
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    const step = e.key === "ArrowRight" ? 1 : -1;
    const from = lists.findIndex((l) => l.id === activeId);
    const next = lists[(from + step + lists.length) % lists.length];
    onSelect(next.id);
    document.getElementById(tabId(next.id))?.focus();
  };

  return (
    <div className="flex flex-wrap items-start gap-1.5">
      <div role="tablist" aria-label="Watchlists" onKeyDown={onKeyDown} className="flex flex-wrap items-start gap-1.5">
        {lists.map((list) =>
          editing?.kind === "rename" && editing.id === list.id ? (
            <NameInput
              key={list.id}
              label={`Rename ${list.name}`}
              initial={list.name}
              onSubmit={onSubmitName}
              onCancel={onCancelEdit}
            />
          ) : (
            <button
              key={list.id}
              id={tabId(list.id)}
              type="button"
              role="tab"
              aria-selected={list.id === activeId}
              aria-controls={PANEL_ID}
              tabIndex={list.id === activeId ? 0 : -1}
              onClick={() => onSelect(list.id)}
              onDoubleClick={() => onStartRename(list.id)}
              className="rounded-lg border border-line bg-panel2 px-3 py-1.5 font-semibold text-mut transition-colors hover:border-mut hover:text-tx aria-selected:border-up/50 aria-selected:bg-up/12 aria-selected:text-tx"
            >
              {list.name}
              <span className="ml-1.5 num text-[10.5px] opacity-70">{list.symbols.length}</span>
            </button>
          ),
        )}
      </div>

      {editing?.kind === "new" ? (
        <NameInput label="New watchlist name" onSubmit={onSubmitName} onCancel={onCancelEdit} />
      ) : (
        <Button onClick={onStartNew}>
          <Plus size={13} aria-hidden /> New
        </Button>
      )}
    </div>
  );
};
export default WatchlistTabs;
