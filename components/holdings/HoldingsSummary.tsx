import Panel from "@/components/ui/Panel";
import type { Summary } from "@/lib/holdings/model";
import { formatMoney, formatPct } from "@/lib/market/money";

const Tile = ({ label, children, tone = "" }: { label: string; children: string; tone?: string }) => (
  <div className="grid min-w-0 gap-1 rounded-[10px] border border-line bg-panel2 px-3 py-2.5">
    <dt className="text-[9.5px] font-semibold tracking-[.08em] text-mut uppercase">{label}</dt>
    <dd className={`truncate num text-[16px] font-bold ${tone}`}>{children}</dd>
  </div>
);

/** Totals over the rows in the table below, so they always add up to what's on screen. */
const HoldingsSummary = ({ summary }: { summary: Summary }) => {
  const { invested, value, pnl } = summary;
  const tone = pnl > 0 ? "text-up" : pnl < 0 ? "text-dn" : "text-mut";

  return (
    <Panel aria-label="Portfolio summary">
      <dl className="grid grid-cols-4 gap-2 max-md:grid-cols-2">
        <Tile label="Total invested">{formatMoney(invested)}</Tile>
        <Tile label="Current value">{formatMoney(value)}</Tile>
        <Tile label="Total P&L" tone={tone}>
          {formatMoney(pnl, { sign: true })}
        </Tile>
        <Tile label="Total P&L %" tone={tone}>
          {formatPct(pnl, invested)}
        </Tile>
      </dl>
    </Panel>
  );
};
export default HoldingsSummary;
