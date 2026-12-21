import { formatMoney } from "@/lib/market/money";
import { STOCKS, type StockSymbol } from "@/lib/market/stocks";

// Every amount is whole paise (₹1 = 100), so balances and order values stay exact.

export type Side = "buy" | "sell";

export type Order = {
  id: string;
  symbol: StockSymbol;
  side: Side;
  qty: number;
  price: number; // executed LTP, paise
  value: number; // qty × price, paise
  at: number; // epoch ms
  balanceAfter: number; // paise
  heldAfter: number; // shares of this symbol held once the order filled
};

/** `invested` is the exact total paid for the shares still held; average cost is derived from it. */
export type Holding = { symbol: StockSymbol; qty: number; invested: number };

export type Account = { balance: number; holdings: Holding[]; orders: Order[] }; // orders: oldest first

export const STARTING_BALANCE = 100_000_000; // ₹10,00,000.00
export const MAX_QUANTITY = 10_000_000;

export const initialAccount = (): Account => ({ balance: STARTING_BALANCE, holdings: [], orders: [] });

export const heldQty = (account: Account, symbol: StockSymbol) =>
  account.holdings.find((h) => h.symbol === symbol)?.qty ?? 0;

/** Average cost per share, for display only: the exact figure is `invested`, which this rounds to the paisa. */
export const averageCost = (h: Holding) => Math.round(h.invested / h.qty);

type Parsed = { ok: true; qty: number } | { ok: false; error: string };

/** Strict whole-number parsing, so "1e3", "1.5", "-2" and "abc" each get a clear reason. */
export const parseQuantity = (input: string): Parsed => {
  const text = input.trim();
  if (!text) return { ok: false, error: "Enter a quantity" };
  if (!/^[+-]?\d+(\.\d+)?$/.test(text)) return { ok: false, error: "Quantity must be a number" };

  const n = Number(text);
  if (n <= 0) return { ok: false, error: "Quantity must be at least 1" };
  if (!Number.isInteger(n)) return { ok: false, error: "Quantity must be a whole number" };
  if (n > MAX_QUANTITY) {
    return { ok: false, error: `Quantity can't be more than ${new Intl.NumberFormat("en-IN").format(MAX_QUANTITY)}` };
  }
  return { ok: true, qty: n };
};

/** Why this order can't be placed against the account, or null when it can. */
export const checkOrder = (account: Account, symbol: StockSymbol, side: Side, qty: number, price: number) => {
  if (side === "buy") {
    const value = qty * price;
    return value > account.balance
      ? `Order value ${formatMoney(value)} is more than your balance ${formatMoney(account.balance)}`
      : null;
  }
  const held = heldQty(account, symbol);
  if (held === 0) return `You don't hold any ${symbol} to sell`;
  return qty > held ? `You hold only ${held} ${held === 1 ? "share" : "shares"} of ${symbol}` : null;
};

export type OrderRequest = { id: string; symbol: StockSymbol; side: Side; qty: number; price: number; at: number };
export type PlaceResult =
  { ok: true; account: Account; order: Order; duplicate: boolean } | { ok: false; error: string };

/** Invested amount left after selling part of a holding: proportional, rounded half up to the paisa. */
const investedAfterSell = (holding: Holding, sold: number) => {
  // BigInt keeps invested × quantity exact however large it gets.
  const keep = BigInt(holding.qty - sold);
  const total = BigInt(holding.qty);
  return Number((BigInt(holding.invested) * keep * BigInt(2) + total) / (total * BigInt(2)));
};

/** Fills a market order at `req.price`. A repeated order id returns the original order and changes nothing. */
export const placeOrder = (account: Account, req: OrderRequest): PlaceResult => {
  const existing = account.orders.find((o) => o.id === req.id);
  if (existing) return { ok: true, account, order: existing, duplicate: true };

  if (!Number.isSafeInteger(req.qty) || req.qty < 1 || req.qty > MAX_QUANTITY) {
    return { ok: false, error: "Enter a whole quantity of at least 1" };
  }
  if (!Number.isSafeInteger(req.price) || req.price <= 0) return { ok: false, error: "No price available" };

  const error = checkOrder(account, req.symbol, req.side, req.qty, req.price);
  if (error) return { ok: false, error };

  const value = req.qty * req.price;
  const holding = account.holdings.find((h) => h.symbol === req.symbol);
  let balance: number;
  let next: Holding | undefined;

  if (req.side === "buy") {
    balance = account.balance - value;
    next = { symbol: req.symbol, qty: (holding?.qty ?? 0) + req.qty, invested: (holding?.invested ?? 0) + value };
  } else {
    balance = account.balance + value;
    const left = holding!.qty - req.qty; // checkOrder guarantees a holding with enough shares
    next = left === 0 ? undefined : { ...holding!, qty: left, invested: investedAfterSell(holding!, req.qty) };
  }

  // holdings stay in first-bought order: update in place, append a new one, drop a sold-out one
  const holdings = !next
    ? account.holdings.filter((h) => h !== holding)
    : holding
      ? account.holdings.map((h) => (h === holding ? next : h))
      : [...account.holdings, next];

  const placed: Order = {
    id: req.id,
    symbol: req.symbol,
    side: req.side,
    qty: req.qty,
    price: req.price,
    value,
    at: req.at,
    balanceAfter: balance,
    heldAfter: next?.qty ?? 0,
  };
  return {
    ok: true,
    duplicate: false,
    order: placed,
    account: { balance, holdings, orders: [...account.orders, placed] },
  };
};

const KNOWN = new Set<string>(STOCKS.map((s) => s.symbol));
const isInt = (n: unknown, min = 0): n is number => Number.isSafeInteger(n) && (n as number) >= min;

/** Turns stored JSON into a valid account; null (→ a fresh account) when it can't be trusted. */
export const sanitizeAccount = (raw: unknown): Account | null => {
  if (!raw || typeof raw !== "object") return null;
  const { balance, holdings, orders } = raw as Record<string, unknown>;
  if (!isInt(balance) || !Array.isArray(holdings) || !Array.isArray(orders)) return null;

  const seen = new Set<string>();
  const cleanHoldings: Holding[] = [];
  for (const h of holdings) {
    const { symbol, qty, invested } = (h ?? {}) as Record<string, unknown>;
    if (typeof symbol !== "string" || !KNOWN.has(symbol) || seen.has(symbol) || !isInt(qty, 1) || !isInt(invested)) {
      continue;
    }
    seen.add(symbol);
    cleanHoldings.push({ symbol: symbol as StockSymbol, qty, invested });
  }

  const ids = new Set<string>();
  const cleanOrders: Order[] = [];
  for (const o of orders) {
    const r = (o ?? {}) as Record<string, unknown>;
    if (
      typeof r.id !== "string" ||
      !r.id ||
      ids.has(r.id) ||
      typeof r.symbol !== "string" ||
      !KNOWN.has(r.symbol) ||
      (r.side !== "buy" && r.side !== "sell") ||
      !isInt(r.qty, 1) ||
      !isInt(r.price, 1) ||
      !isInt(r.value) ||
      r.value !== r.qty * r.price ||
      !isInt(r.at) ||
      !isInt(r.balanceAfter) ||
      !isInt(r.heldAfter)
    ) {
      continue;
    }
    ids.add(r.id);
    cleanOrders.push(r as Order);
  }
  return { balance, holdings: cleanHoldings, orders: cleanOrders };
};
