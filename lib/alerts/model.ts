import { priceBand } from "@/lib/market/feed";
import { formatMoney, parseMoney } from "@/lib/market/money";
import { STOCK_BY_SYMBOL, STOCKS, type StockSymbol } from "@/lib/market/stocks";

// Prices are whole paise. An alert is one-shot: once it has fired it stays triggered.

export type Direction = "above" | "below";

export type Alert = {
  id: string;
  symbol: StockSymbol;
  direction: Direction;
  target: number; // paise
  createdAt: number; // epoch ms
  triggeredAt?: number; // set when it fires
  triggeredPrice?: number; // paise: the price that reached the target
};

export const isActive = (alert: Alert) => alert.triggeredAt === undefined;

/** "above" fires at or over the target, "below" at or under it. */
export const crossed = (alert: Alert, ltp: number) =>
  alert.direction === "above" ? ltp >= alert.target : ltp <= alert.target;

type TargetResult = { ok: true; target: number } | { ok: false; error: string };

/**
 * Whether `text` can be saved as the target of a new alert. It must be a valid price, on the
 * correct side of the current price (otherwise it would fire at once), and inside the day's range
 * (otherwise it could never fire).
 */
export const checkTarget = (text: string, symbol: StockSymbol, direction: Direction, ltp: number): TargetResult => {
  const parsed = parseMoney(text);
  if (!parsed.ok) return parsed;
  const target = parsed.paise;

  if (direction === "above" && target <= ltp)
    return { ok: false, error: `Must be above the current price ${formatMoney(ltp)}` };
  if (direction === "below" && target >= ltp)
    return { ok: false, error: `Must be below the current price ${formatMoney(ltp)}` };

  const { low, high } = priceBand(STOCK_BY_SYMBOL[symbol].prevClose);
  if (target < low || target > high) {
    return { ok: false, error: `Outside today's range ${formatMoney(low)} – ${formatMoney(high)}` };
  }
  return { ok: true, target };
};

/** A cheap check, used on every tick: has any active alert on `symbol` been reached? */
export const hasCrossed = (alerts: readonly Alert[], symbol: StockSymbol, ltp: number) =>
  alerts.some((a) => isActive(a) && a.symbol === symbol && crossed(a, ltp));

/**
 * Marks every active alert on `symbol` that `ltp` has reached as triggered, all at once.
 * `fired` holds those alerts as they are now; when nothing fires, `alerts` is the same array.
 */
export const triggerCrossed = (alerts: Alert[], symbol: StockSymbol, ltp: number, at: number) => {
  const fired: Alert[] = [];
  const next = alerts.map((a) => {
    if (!isActive(a) || a.symbol !== symbol || !crossed(a, ltp)) return a;
    const triggered = { ...a, triggeredAt: at, triggeredPrice: ltp };
    fired.push(triggered);
    return triggered;
  });
  return { alerts: fired.length ? next : alerts, fired };
};

/** Active alerts, newest first, and triggered ones, most recently fired first. */
export const splitAlerts = (alerts: readonly Alert[]) => ({
  active: alerts.filter(isActive).sort((a, b) => b.createdAt - a.createdAt),
  triggered: alerts.filter((a) => !isActive(a)).sort((a, b) => (b.triggeredAt ?? 0) - (a.triggeredAt ?? 0)),
});

/** "Above ₹1,460.00" */
export const describeAlert = (alert: Pick<Alert, "direction" | "target">) =>
  `${alert.direction === "above" ? "Above" : "Below"} ${formatMoney(alert.target)}`;

const KNOWN = new Set<string>(STOCKS.map((s) => s.symbol));
const isInt = (n: unknown, min = 0): n is number => Number.isSafeInteger(n) && (n as number) >= min;

/** Turns stored JSON into valid alerts; null when it isn't a list. Entries that don't make sense are dropped. */
export const sanitizeAlerts = (raw: unknown): Alert[] | null => {
  if (!Array.isArray(raw)) return null;

  const ids = new Set<string>();
  const alerts: Alert[] = [];
  for (const item of raw) {
    const a = (item ?? {}) as Record<string, unknown>;
    const fired = a.triggeredAt !== undefined || a.triggeredPrice !== undefined;
    if (
      typeof a.id !== "string" ||
      !a.id ||
      ids.has(a.id) ||
      typeof a.symbol !== "string" ||
      !KNOWN.has(a.symbol) ||
      (a.direction !== "above" && a.direction !== "below") ||
      !isInt(a.target, 1) ||
      !isInt(a.createdAt) ||
      (fired && (!isInt(a.triggeredAt) || !isInt(a.triggeredPrice, 1)))
    ) {
      continue;
    }
    ids.add(a.id);
    alerts.push({
      id: a.id,
      symbol: a.symbol as StockSymbol,
      direction: a.direction,
      target: a.target,
      createdAt: a.createdAt,
      ...(fired ? { triggeredAt: a.triggeredAt as number, triggeredPrice: a.triggeredPrice as number } : {}),
    });
  }
  return alerts;
};
