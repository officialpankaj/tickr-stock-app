import {
  checkTarget,
  hasCrossed,
  sanitizeAlerts,
  triggerCrossed,
  type Alert,
  type Direction,
} from "@/lib/alerts/model";
import { marketFeed } from "@/lib/market/feed";
import type { StockSymbol } from "@/lib/market/stocks";
import { PersistedStore, type StorageSource } from "@/lib/storage/persistedStore";

export const ALERTS_KEY = "tickr:alerts:v1";

type Options = {
  storage?: StorageSource;
  /** The current price used to validate a new alert; the live feed unless a test supplies one. */
  priceOf?: (symbol: StockSymbol) => number;
  now?: () => number;
  newId?: () => string;
};

type NewAlert = { symbol: StockSymbol; direction: Direction; targetText: string };

export class AlertStore extends PersistedStore<Alert[]> {
  private readonly priceOf: (symbol: StockSymbol) => number;
  private readonly now: () => number;
  private readonly newId: () => string;

  constructor({
    storage,
    priceOf = (s) => marketFeed.getQuote(s).ltp,
    now = Date.now,
    newId = () => crypto.randomUUID(),
  }: Options = {}) {
    super(ALERTS_KEY, storage);
    this.priceOf = priceOf;
    this.now = now;
    this.newId = newId;
  }

  protected seed(): Alert[] {
    return [];
  }

  protected parse(raw: unknown) {
    return sanitizeAlerts(raw);
  }

  /** Saves a new alert, but only if the target is valid against the price right now. */
  create = (input: NewAlert) => {
    const alerts = this.current();
    const checked = checkTarget(input.targetText, input.symbol, input.direction, this.priceOf(input.symbol));
    if (!checked.ok) return checked;

    const alert: Alert = {
      id: this.newId(),
      symbol: input.symbol,
      direction: input.direction,
      target: checked.target,
      createdAt: this.now(),
    };
    this.commit(alerts, [...alerts, alert]);
    return { ok: true, alert } as const;
  };

  remove = (id: string) => {
    const alerts = this.current();
    if (alerts.some((a) => a.id === id)) {
      this.commit(
        alerts,
        alerts.filter((a) => a.id !== id),
      );
    }
  };

  /**
   * Called with every tick, so it is cheap when no alert is reached. When one is, it re-reads
   * storage first: an alert deleted, or already fired, in another tab must not fire here. Every
   * alert the price reached is marked triggered in a single write and returned for the toasts.
   */
  evaluate = (symbol: StockSymbol, ltp: number): Alert[] => {
    if (!hasCrossed(this.getSnapshot(), symbol, ltp)) return [];

    const current = this.current();
    const { alerts, fired } = triggerCrossed(current, symbol, ltp, this.now());
    this.commit(current, alerts);
    return fired;
  };
}

export const alertStore = new AlertStore();
