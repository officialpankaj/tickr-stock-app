"use client";

import { formatMoney, formatPct } from "@/lib/market/money";
import { STOCKS, type Stock } from "@/lib/market/stocks";
import { useQuote } from "@/lib/market/useQuote";

// Each row subscribes to its own symbol, so a tick re-renders one row, never the table.
const QuoteRow = ({ stock }: { stock: Stock }) => {
  const { ltp, prevClose, dir, seq } = useQuote(stock.symbol);
  const change = ltp - prevClose;
  const tone = change > 0 ? "text-up" : change < 0 ? "text-dn" : "text-mut";

  return (
    <tr className="hover:bg-panel2">
      <td className="font-tick text-[13px] font-bold tracking-[.03em]">{stock.symbol}</td>
      <td className="text-left text-mut max-sm:hidden">{stock.name}</td>
      <td className="num text-[12.5px] font-semibold">
        {/* a new key per tick restarts the CSS flash on just this cell */}
        <span key={seq} className={seq === 0 ? undefined : dir > 0 ? "flash-up" : "flash-dn"}>
          {formatMoney(ltp, { symbol: false })}
        </span>
      </td>
      <td className={`num ${tone}`}>{formatMoney(change, { symbol: false, sign: true })}</td>
      <td className={`num ${tone}`}>{formatPct(change, prevClose)}</td>
    </tr>
  );
};

const PriceTable = () => (
  <table className="data-table">
    <thead>
      <tr>
        <th scope="col">Symbol</th>
        <th scope="col" className="text-left max-sm:hidden">
          Company
        </th>
        <th scope="col">LTP ₹</th>
        <th scope="col">Change</th>
        <th scope="col">Change %</th>
      </tr>
    </thead>
    <tbody>
      {STOCKS.map((stock) => (
        <QuoteRow key={stock.symbol} stock={stock} />
      ))}
    </tbody>
  </table>
);
export default PriceTable;
