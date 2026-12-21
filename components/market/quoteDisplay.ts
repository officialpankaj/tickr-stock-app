import type { Quote } from "@/lib/market/feed";
import { formatMoney, formatPct } from "@/lib/market/money";

/** How a quote is shown wherever prices appear: formatted text, colour, and the tick flash. */
export const quoteDisplay = ({ ltp, prevClose, dir, seq }: Quote) => {
  const change = ltp - prevClose;
  return {
    price: formatMoney(ltp, { symbol: false }),
    change: formatMoney(change, { symbol: false, sign: true }),
    pct: formatPct(change, prevClose),
    tone: change > 0 ? "text-up" : change < 0 ? "text-dn" : "text-mut",
    // seq === 0: no tick yet, nothing to flash
    flash: seq === 0 ? undefined : dir > 0 ? "flash-up" : "flash-dn",
  };
};
