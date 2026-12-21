import { initialAccount, placeOrder, sanitizeAccount, type Account, type Side } from "@/lib/account/model";
import { marketFeed } from "@/lib/market/feed";
import type { StockSymbol } from "@/lib/market/stocks";
import { PersistedStore, type StorageSource } from "@/lib/storage/persistedStore";

export const ACCOUNT_KEY = "tickr:account:v1";

type Options = {
  storage?: StorageSource;
  /** The price an order fills at; the live feed unless a test supplies one. */
  priceOf?: (symbol: StockSymbol) => number;
  now?: () => number;
};

type PlaceInput = { id: string; symbol: StockSymbol; side: Side; qty: number };

/** Wallet, holdings and order history, saved together so one trade is one write. */
export class AccountStore extends PersistedStore<Account> {
  private readonly priceOf: (symbol: StockSymbol) => number;
  private readonly now: () => number;

  constructor({ storage, priceOf = (s) => marketFeed.getQuote(s).ltp, now = Date.now }: Options = {}) {
    super(ACCOUNT_KEY, storage);
    this.priceOf = priceOf;
    this.now = now;
  }

  protected seed() {
    return initialAccount();
  }

  protected parse(raw: unknown) {
    return sanitizeAccount(raw);
  }

  /**
   * Fills a market order at the price right now. It re-reads storage first, so a stale tab can't
   * spend money another tab already did, and the same `id` twice places one order.
   */
  place = (input: PlaceInput) => {
    const account = this.current();
    const result = placeOrder(account, { ...input, price: this.priceOf(input.symbol), at: this.now() });
    if (!result.ok) return result;
    this.commit(account, result.account);
    return { ok: true, order: result.order } as const;
  };

  /** Back to the starting wallet with no holdings or orders. */
  reset = () => this.commit(this.current(), initialAccount());
}

export const accountStore = new AccountStore();
