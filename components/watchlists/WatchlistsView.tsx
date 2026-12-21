"use client";

import { useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import Button from "@/components/ui/Button";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import IconButton from "@/components/ui/IconButton";
import Panel from "@/components/ui/Panel";
import StockPicker from "@/components/watchlists/StockPicker";
import WatchlistTable from "@/components/watchlists/WatchlistTable";
import WatchlistTabs, { PANEL_ID, tabId, type Editing } from "@/components/watchlists/WatchlistTabs";
import { watchlistStore } from "@/lib/watchlists/store";
import { useWatchlists } from "@/lib/watchlists/useWatchlists";

// Shown until saved lists are read, so a returning user never sees a flash of "no watchlists".
const Skeleton = () => (
  <Panel aria-busy="true" aria-label="Loading watchlists">
    <div className="flex gap-1.5">
      <div className="h-8 w-28 animate-pulse rounded-lg bg-line/70" />
      <div className="h-8 w-20 animate-pulse rounded-lg bg-line/70" />
    </div>
    <div className="mt-3 grid gap-2">
      {Array.from({ length: 5 }, (_, i) => (
        <div key={i} className="h-7 animate-pulse rounded bg-line/50" />
      ))}
    </div>
  </Panel>
);

const WatchlistsView = () => {
  const lists = useWatchlists();
  const [activeId, setActiveId] = useState<string>();
  const [editing, setEditing] = useState<Editing>(null);
  const [confirmId, setConfirmId] = useState<string>();

  if (!lists) return <Skeleton />;

  // If the selected list was deleted (here or in another tab), fall back to the first.
  const active = lists.find((l) => l.id === activeId) ?? lists[0];
  const toDelete = lists.find((l) => l.id === confirmId);

  const submitName = (name: string) => {
    if (editing?.kind === "rename") {
      const error = watchlistStore.rename(editing.id, name);
      if (!error) setEditing(null);
      return error;
    }
    const result = watchlistStore.create(name);
    if (!result.ok) return result.error;
    setActiveId(result.id);
    setEditing(null);
    return null;
  };

  const deleteList = (id: string) => {
    const i = lists.findIndex((l) => l.id === id);
    const neighbour = lists[i + 1] ?? lists[i - 1];
    watchlistStore.remove(id);
    if (id === active?.id) setActiveId(neighbour?.id);
    setConfirmId(undefined);
  };

  return (
    <Panel>
      {active ? (
        <>
          <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
            <WatchlistTabs
              lists={lists}
              activeId={active.id}
              editing={editing}
              onSelect={setActiveId}
              onStartNew={() => setEditing({ kind: "new" })}
              onStartRename={(id) => setEditing({ kind: "rename", id })}
              onSubmitName={submitName}
              onCancelEdit={() => setEditing(null)}
            />
            <div className="flex items-center gap-1">
              <StockPicker list={active} />
              <IconButton label={`Rename ${active.name}`} onClick={() => setEditing({ kind: "rename", id: active.id })}>
                <Pencil size={14} aria-hidden />
              </IconButton>
              <IconButton label={`Delete ${active.name}`} onClick={() => setConfirmId(active.id)}>
                <Trash2 size={14} aria-hidden />
              </IconButton>
            </div>
          </div>

          <div id={PANEL_ID} role="tabpanel" aria-labelledby={tabId(active.id)} className="mt-3">
            <WatchlistTable list={active} />
          </div>
        </>
      ) : (
        <div className="grid justify-items-center gap-3 py-10 text-center">
          <p className="font-tick text-[15px] font-bold tracking-[.06em] uppercase">No watchlists yet</p>
          <p className="max-w-xs text-mut">Create a watchlist to follow live prices for the stocks you care about.</p>
          {editing?.kind === "new" ? (
            <WatchlistTabs
              lists={lists}
              activeId=""
              editing={editing}
              onSelect={setActiveId}
              onStartNew={() => setEditing({ kind: "new" })}
              onStartRename={() => {}}
              onSubmitName={submitName}
              onCancelEdit={() => setEditing(null)}
            />
          ) : (
            <Button variant="primary" onClick={() => setEditing({ kind: "new" })}>
              <Plus size={13} aria-hidden /> Create watchlist
            </Button>
          )}
        </div>
      )}

      <ConfirmDialog
        open={toDelete !== undefined}
        onOpenChange={(open) => !open && setConfirmId(undefined)}
        title="Delete watchlist"
        description={`"${toDelete?.name ?? ""}" and its ${toDelete?.symbols.length ?? 0} stocks will be removed. This can't be undone.`}
        confirmLabel="Delete"
        onConfirm={() => toDelete && deleteList(toDelete.id)}
      />
    </Panel>
  );
};
export default WatchlistsView;
