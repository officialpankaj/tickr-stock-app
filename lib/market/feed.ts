import {
  browserChannel,
  browserLocks,
  LEAD_LOCK,
  type ChannelLike,
  type Command,
  type FeedMessage,
  type LocksLike,
  type TickData,
} from "@/lib/market/feedLink";
import { TICK_PAISE } from "@/lib/market/money";
import { STOCKS, type StockSymbol } from "@/lib/market/stocks";

export type Quote = Readonly<{
  symbol: StockSymbol;
  ltp: number; // paise
  prevClose: number; // paise
  dir: -1 | 0 | 1; // direction of the last tick, 0 before the first
  seq: number; // ticks seen for this symbol; changes on every update
}>;

export type FeedStats = Readonly<{ running: boolean; rate: number; ticksPerSec: number }>;

export const DEFAULT_TICK_RATE = 10; // ticks/sec across all 10 stocks
export const MAX_TICK_RATE = 200;

const BAND_DIVISOR = 10; // NSE-style price band: stay within ±10% (1/10) of previous close

/** The lowest and highest price a stock can reach today: ±10% of previous close, on the ₹0.05 grid. */
export const priceBand = (prevClose: number) => {
  const reach = Math.floor(prevClose / BAND_DIVISOR / TICK_PAISE) * TICK_PAISE;
  return { low: prevClose - reach, high: prevClose + reach };
};

const VOLATILITY = 0.0001; // largest single move ≈ 0.01% of price
const PUMP_MS = 50;
const SAVE_MS = 2000;
const STORAGE_KEY = "tickr:prices";

type Options = {
  random?: () => number;
  /** How a batch of updates is delivered; a frame by default so React renders at most once per frame. */
  schedule?: (flush: () => void) => void;
  /** How tabs reach each other and agree on who generates prices; the browser's by default. */
  channel?: () => ChannelLike | undefined;
  locks?: () => LocksLike | undefined;
};

const nextFrame = (fn: () => void) =>
  typeof requestAnimationFrame === "function" ? requestAnimationFrame(fn) : queueMicrotask(fn);

const toTickData = ({ symbol, ltp, dir, seq }: Quote): TickData => ({ symbol, ltp, dir, seq });

/**
 * In-browser mock market data: the only source of prices in the app, in every open tab.
 *
 * One tab (the leader) generates ticks on a timer and broadcasts them; the other tabs (followers)
 * apply what they receive, so all tabs show the same prices. The leader is chosen with the Web Locks
 * API and is the tab being looked at, since a background tab's timers are throttled by the browser.
 * If the leader closes, a waiting tab takes over from the prices it has already received. Without
 * those APIs, a tab simply runs its own feed.
 *
 * Ticks are kept in a Map and pushed to per-symbol subscribers once per animation frame, so a tick
 * re-renders only that symbol's cells.
 */
export class MarketFeed {
  private readonly quotes = new Map<StockSymbol, Quote>();
  private readonly initial: ReadonlyMap<StockSymbol, Quote>;
  private readonly listeners = new Map<StockSymbol, Set<() => void>>();
  private readonly statsListeners = new Set<() => void>();
  private readonly dirty = new Set<StockSymbol>();
  private readonly tickListeners = new Set<(quote: Quote) => void>();
  private readonly quoteLists = new Map<string, readonly Quote[]>(); // last array handed out per set of symbols
  private readonly initialLists = new Map<string, readonly Quote[]>();
  private readonly random: () => number;
  private readonly schedule: (flush: () => void) => void;
  private readonly makeChannel: () => ChannelLike | undefined;
  private readonly getLocks: () => LocksLike | undefined;
  private stats: FeedStats = { running: false, rate: DEFAULT_TICK_RATE, ticksPerSec: 0 };
  private readonly serverStats: FeedStats = { ...this.stats, running: true };
  private flushQueued = false;
  private restored = false;
  private connected = false;
  private role: "leader" | "follower" = "leader"; // a lone tab leads itself
  private link?: ChannelLike;
  private locks?: LocksLike;
  private waitingForLead?: AbortController;
  private leadRequest = 0; // which lock request is current, so an old one finishing late can't undo a newer one
  private releaseLead?: () => void;
  private outbox: TickData[] = [];
  private timer?: ReturnType<typeof setInterval>;
  private lastPump = 0;
  private due = 0;
  private ticksSinceStats = 0;
  private lastStats = 0;
  private lastSave = 0;

  constructor({
    random = Math.random,
    schedule = nextFrame,
    channel = browserChannel,
    locks = browserLocks,
  }: Options = {}) {
    this.random = random;
    this.schedule = schedule;
    this.makeChannel = channel;
    this.getLocks = locks;
    for (const { symbol, prevClose } of STOCKS) {
      this.quotes.set(symbol, { symbol, ltp: prevClose, prevClose, dir: 0, seq: 0 });
    }
    this.initial = new Map(this.quotes);
  }

  /** Whether this tab is the one generating prices right now. */
  get isLeader() {
    return this.timer !== undefined;
  }

  getQuote = (symbol: StockSymbol) => this.quotes.get(symbol)!;

  /** The pre-start quote, identical on server and client, for hydration. */
  getInitialQuote = (symbol: StockSymbol) => this.initial.get(symbol)!;

  subscribe = (symbol: StockSymbol, listener: () => void) => {
    let set = this.listeners.get(symbol);
    if (!set) this.listeners.set(symbol, (set = new Set()));
    set.add(listener);
    return () => void set.delete(listener);
  };

  /**
   * The quotes for several stocks as one array, which stays the same object until one of them
   * ticks, so it can be a React snapshot. Lets a view that depends on all of them (a sorted
   * holdings list) re-render once per frame instead of once per stock.
   */
  getQuotes = (symbols: readonly StockSymbol[]) => this.stable(this.quoteLists, symbols, this.getQuote);
  getInitialQuotes = (symbols: readonly StockSymbol[]) => this.stable(this.initialLists, symbols, this.getInitialQuote);

  /**
   * Calls `listener` with the new quote on every single tick, as it happens, whether this tab
   * generated it or received it. Unlike `subscribe`, which batches a frame's worth, nothing is
   * skipped: for logic that must not miss a price.
   */
  subscribeTicks = (listener: (quote: Quote) => void) => {
    this.tickListeners.add(listener);
    return () => void this.tickListeners.delete(listener);
  };

  /** Calls `listener` whenever any of `symbols` ticks (once per ticked symbol in a frame). */
  subscribeMany = (symbols: readonly StockSymbol[], listener: () => void) => {
    const unsubscribes = symbols.map((s) => this.subscribe(s, listener));
    return () => unsubscribes.forEach((off) => off());
  };

  getStats = () => this.stats;
  /** Server/hydration value. The feed connects on mount, so render it as live to avoid a "paused" flicker. */
  getInitialStats = () => this.serverStats;

  subscribeStats = (listener: () => void) => {
    this.statsListeners.add(listener);
    return () => void this.statsListeners.delete(listener);
  };

  /** Joins the shared feed (or runs a feed of its own if tabs can't be coordinated). Call once per page. */
  connect = () => {
    if (this.connected) return;
    this.connected = true;
    if (!this.restored) this.restore();
    this.setStats({ running: true });
    window.addEventListener("pagehide", this.save);

    const locks = this.getLocks();
    const link = locks ? this.makeChannel() : undefined;
    if (!locks || !link) return this.becomeLeader();

    this.role = "follower";
    this.locks = locks;
    this.link = link;
    link.onmessage = (event) => this.receive(event.data);
    document.addEventListener("visibilitychange", this.onVisibilityChange);
    link.postMessage({ type: "hello" }); // if a leader exists, it answers with the current prices
    this.requestLead(document.visibilityState === "visible");
  };

  /** Leaves the shared feed. If this tab was the leader, another open tab takes over. */
  disconnect = () => {
    if (!this.connected) return;
    this.connected = false;
    this.stepDown();
    this.save();
    window.removeEventListener("pagehide", this.save);
    document.removeEventListener("visibilitychange", this.onVisibilityChange);
    this.waitingForLead?.abort();
    this.waitingForLead = undefined;
    this.leadRequest++; // any request still finishing belongs to the connection that just ended
    this.releaseLead?.();
    this.releaseLead = undefined;
    if (this.link) {
      this.link.onmessage = null;
      this.link.close();
    }
    this.link = this.locks = undefined;
    this.role = "leader";
  };

  /** These three change the feed for every open tab. */
  setRate = (rate: number) => this.command({ rate: Math.min(MAX_TICK_RATE, Math.max(1, Math.round(rate) || 1)) });
  pause = () => this.command({ paused: true });
  resume = () => this.command({ paused: false });

  /** Emits the ticks owed for `elapsedMs` at the current rate. */
  advance = (elapsedMs: number) => {
    // A hidden tab's timer is throttled to ~1/s; catch up at most a second of ticks, not a burst.
    this.due = Math.min(this.due + (elapsedMs * this.stats.rate) / 1000, this.stats.rate);
    const count = Math.floor(this.due);
    this.due -= count;
    for (let i = 0; i < count; i++) this.tick();
    this.sendOutbox();
  };

  /** One price move on one random stock, in whole ₹0.05 steps, never zero. */
  tick = () => {
    const { symbol } = STOCKS[Math.floor(this.random() * STOCKS.length)];
    const q = this.quotes.get(symbol)!;
    const maxSteps = Math.max(1, Math.round((q.ltp * VOLATILITY) / TICK_PAISE));
    const move = (1 + Math.floor(this.random() * maxSteps)) * TICK_PAISE;
    let dir: 1 | -1 = this.random() < 0.5 ? -1 : 1;
    if (Math.abs(q.ltp + dir * move - q.prevClose) > q.prevClose / BAND_DIVISOR) dir = dir === 1 ? -1 : 1;

    const next: Quote = { ...q, ltp: q.ltp + dir * move, dir, seq: q.seq + 1 };
    this.quotes.set(symbol, next);
    this.ticksSinceStats++;
    if (this.link) this.outbox.push(toTickData(next));
    this.markDirty(symbol);
    this.notifyTick(next);
  };

  private pump = () => {
    const now = performance.now();
    if (this.stats.running) this.advance(now - this.lastPump);
    this.lastPump = now;

    if (now - this.lastStats >= 1000) {
      const ticksPerSec = this.stats.running ? (this.ticksSinceStats * 1000) / (now - this.lastStats) : 0;
      this.setStats({ ticksPerSec });
      this.sendState();
      this.ticksSinceStats = 0;
      this.lastStats = now;
    }
    if (now - this.lastSave >= SAVE_MS) {
      this.save();
      this.lastSave = now;
    }
  };

  // --- leader election -------------------------------------------------------------------

  /** Asks to be the leader. `steal` takes it from the current leader at once; otherwise this waits in line. */
  private requestLead(steal: boolean) {
    if (!this.locks || !this.connected) return;
    this.waitingForLead?.abort(); // never wait in line twice
    this.waitingForLead = undefined;
    const request = ++this.leadRequest;

    let options: { steal?: boolean; signal?: AbortSignal };
    if (steal) {
      options = { steal: true };
    } else {
      this.waitingForLead = new AbortController();
      options = { signal: this.waitingForLead.signal };
    }

    let held = false;
    this.locks
      .request(
        LEAD_LOCK,
        options,
        () =>
          new Promise<void>((release) => {
            held = true; // the lock is ours until `release` is called, or someone steals it
            this.releaseLead = release;
            this.becomeLeader();
          }),
      )
      .catch(() => undefined) // cancelled while waiting, or stolen
      .then(() => {
        if (!held || request !== this.leadRequest) return; // cancelled, or superseded by a newer request
        this.releaseLead = undefined;
        if (!this.connected) return; // we let go on purpose
        this.stepDown(); // another tab took over: follow it,
        this.requestLead(false); // and wait in line in case it goes away
      });
  }

  private becomeLeader() {
    this.role = "leader";
    this.waitingForLead = undefined;
    this.lastPump = this.lastStats = this.lastSave = performance.now();
    this.due = 0;
    this.ticksSinceStats = 0;
    this.timer ??= setInterval(this.pump, PUMP_MS);
    this.sendState();
  }

  private stepDown() {
    if (this.timer) clearInterval(this.timer);
    this.timer = undefined;
    this.outbox = [];
    if (this.link) this.role = "follower";
  }

  /** The tab being looked at should lead: a background tab's timers are throttled to a crawl. */
  private onVisibilityChange = () => {
    if (document.visibilityState === "visible" && this.role === "follower") this.requestLead(true);
  };

  // --- messages --------------------------------------------------------------------------

  private receive(message: FeedMessage) {
    switch (message.type) {
      case "hello":
        if (this.role === "leader") {
          this.send({ type: "snapshot", quotes: [...this.quotes.values()].map(toTickData), state: this.stats });
        }
        break;
      case "snapshot":
        if (this.role === "follower") {
          this.applyTicks(message.quotes, false);
          this.adopt(message.state);
        }
        break;
      case "ticks":
        if (this.role === "follower") this.applyTicks(message.ticks, true);
        break;
      case "state":
        if (this.role === "follower") this.adopt(message.state);
        break;
      case "command":
        if (this.role === "leader") this.apply(message.command);
        break;
    }
  }

  /** Shows ticks that the leader generated. Alerts hear them too, exactly as if generated here. */
  private applyTicks(ticks: TickData[], notify: boolean) {
    for (const t of ticks) {
      const q = this.quotes.get(t.symbol);
      if (!q) continue;
      const next: Quote = { ...q, ltp: t.ltp, dir: t.dir, seq: t.seq };
      this.quotes.set(t.symbol, next);
      this.markDirty(t.symbol);
      if (notify) this.notifyTick(next);
    }
  }

  private adopt(state: FeedStats) {
    this.stats = { ...state };
    this.statsListeners.forEach((l) => l());
  }

  private send(message: FeedMessage) {
    this.link?.postMessage(message);
  }

  private sendState() {
    this.send({ type: "state", state: this.stats });
  }

  private sendOutbox() {
    if (!this.outbox.length) return;
    this.send({ type: "ticks", ticks: this.outbox });
    this.outbox = [];
  }

  /** A change from this tab: the leader applies it, so a follower asks the leader to. */
  private command(command: Command) {
    if (this.role === "follower" && this.link) this.send({ type: "command", command });
    else this.apply(command);
  }

  private apply(command: Command) {
    if ("rate" in command) {
      this.setStats({ rate: command.rate });
    } else {
      this.setStats({ running: !command.paused, ...(command.paused ? { ticksPerSec: 0 } : {}) });
      this.lastPump = performance.now(); // time spent paused isn't owed as ticks
      this.due = 0;
    }
    this.sendState();
  }

  // --- the rest --------------------------------------------------------------------------

  private notifyTick(quote: Quote) {
    for (const listener of this.tickListeners) {
      try {
        listener(quote);
      } catch (error) {
        console.error("tick listener failed", error); // one bad listener must not stop the feed
      }
    }
  }

  /** The same array as last time when every quote in it is unchanged. */
  private stable(
    cache: Map<string, readonly Quote[]>,
    symbols: readonly StockSymbol[],
    pick: (symbol: StockSymbol) => Quote,
  ) {
    const key = symbols.join(",");
    const next = symbols.map(pick);
    const previous = cache.get(key);
    if (previous && previous.every((q, i) => q === next[i])) return previous;
    cache.set(key, next);
    return next;
  }

  private markDirty(symbol: StockSymbol) {
    this.dirty.add(symbol);
    if (this.flushQueued) return;
    this.flushQueued = true;
    this.schedule(this.flush);
  }

  private flush = () => {
    this.flushQueued = false;
    const symbols = [...this.dirty];
    this.dirty.clear();
    for (const symbol of symbols) this.listeners.get(symbol)?.forEach((l) => l());
  };

  private setStats(patch: Partial<FeedStats>) {
    this.stats = { ...this.stats, ...patch };
    this.statsListeners.forEach((l) => l());
  }

  private save = () => {
    const prices = Object.fromEntries([...this.quotes.values()].map((q) => [q.symbol, q.ltp]));
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(prices));
    } catch {
      // storage full or blocked: prices just restart from previous close next visit
    }
  };

  /** Continues from the last saved prices; anything malformed or off-grid is ignored. */
  private restore() {
    this.restored = true;
    let saved: unknown;
    try {
      saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null");
    } catch {
      return;
    }
    if (!saved || typeof saved !== "object") return;

    for (const q of this.quotes.values()) {
      const ltp = (saved as Record<string, unknown>)[q.symbol];
      const valid =
        Number.isSafeInteger(ltp) &&
        (ltp as number) % TICK_PAISE === 0 &&
        Math.abs((ltp as number) - q.prevClose) <= q.prevClose / BAND_DIVISOR;
      if (!valid) continue;
      this.quotes.set(q.symbol, { ...q, ltp: ltp as number });
      this.markDirty(q.symbol);
    }
  }
}

export const marketFeed = new MarketFeed();
