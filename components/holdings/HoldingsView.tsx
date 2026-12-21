"use client";

import { useMemo } from "react";
import HoldingsSummary from "@/components/holdings/HoldingsSummary";
import Panel from "@/components/ui/Panel";
import type { Holding } from "@/lib/account/model";
import { useAccount } from "@/lib/account/useAccount";
import { buildRows, summarize } from "@/lib/holdings/model";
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

  return (
    <div className="grid gap-3.5">
      <HoldingsSummary summary={summary} />
    </div>
  );
};

const HoldingsView = () => {
  const account = useAccount();
  return account ? <Portfolio holdings={account.holdings} /> : <Skeleton />;
};
export default HoldingsView;
