"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import HoldingsSummary from "@/components/holdings/HoldingsSummary";
import HoldingsTable from "@/components/holdings/HoldingsTable";
import { buttonClass } from "@/components/ui/Button";
import Panel from "@/components/ui/Panel";
import type { Holding } from "@/lib/account/model";
import { useAccount } from "@/lib/account/useAccount";
import { buildRows, DEFAULT_SORT, sortRows, summarize, toggleSort, type Sort } from "@/lib/holdings/model";
import { useQuotes } from "@/lib/market/useQuote";

// Shown until the saved account is read, so a returning user never sees a flash of an empty portfolio.
const Skeleton = () => (
  <div className="grid gap-3.5" aria-busy="true" aria-label="Loading holdings">
    <Panel>
      <div className="grid grid-cols-4 gap-2 max-md:grid-cols-2">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="h-[62px] animate-pulse rounded-[10px] bg-line/50" />
        ))}
      </div>
    </Panel>
    <Panel>
      <div className="grid gap-2">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="h-9 animate-pulse rounded bg-line/50" />
        ))}
      </div>
    </Panel>
  </div>
);

const Portfolio = ({ holdings }: { holdings: Holding[] }) => {
  // one subscription for every held stock: rows, totals and sort order all come from the same prices
  const quotes = useQuotes(holdings.map((h) => h.symbol));
  const rows = useMemo(() => buildRows(holdings, quotes), [holdings, quotes]);
  const summary = useMemo(() => summarize(rows), [rows]);
  const [sort, setSort] = useState<Sort>(DEFAULT_SORT);
  const sorted = useMemo(() => sortRows(rows, sort), [rows, sort]);

  return (
    <div className="grid gap-3.5">
      <HoldingsSummary summary={summary} />

      <Panel
        heading="Holdings"
        note={
          rows.length ? `${rows.length} ${rows.length === 1 ? "stock" : "stocks"} · live P&L against cost` : undefined
        }
      >
        {rows.length === 0 ? (
          <div className="grid justify-items-center gap-1 py-10 text-center">
            <p className="font-tick text-[14px] font-bold tracking-[.06em] uppercase">No holdings yet</p>
            <p className="text-mut">Stocks you buy will show up here with their live profit and loss.</p>
            <Link href="/watchlists" className={`${buttonClass("primary")} mt-2`}>
              Go to watchlists
            </Link>
          </div>
        ) : (
          <HoldingsTable rows={sorted} sort={sort} onSort={(key) => setSort((s) => toggleSort(s, key))} />
        )}
      </Panel>
    </div>
  );
};

const HoldingsView = () => {
  const account = useAccount();
  return account ? <Portfolio holdings={account.holdings} /> : <Skeleton />;
};
export default HoldingsView;
