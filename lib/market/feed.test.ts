import { describe, expect, it, vi } from "vitest";
import { MarketFeed, MAX_TICK_RATE, priceBand } from "@/lib/market/feed";
import { STOCKS } from "@/lib/market/stocks";

// Small seeded PRNG so runs are repeatable.
const seeded = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const syncFeed = (seed = 1) => new MarketFeed({ random: seeded(seed), schedule: (flush) => flush() });

describe("MarketFeed prices", () => {
  it("stay positive, on the ₹0.05 grid and inside the ±10% band over many ticks", () => {
    const feed = syncFeed(42);
    for (let i = 0; i < 100_000; i++) feed.tick();

    for (const { symbol, prevClose } of STOCKS) {
      const { ltp } = feed.getQuote(symbol);
      expect(Number.isSafeInteger(ltp)).toBe(true);
      expect(ltp % 5).toBe(0);
      expect(ltp).toBeGreaterThan(0);
      expect(Math.abs(ltp - prevClose)).toBeLessThanOrEqual(prevClose * 0.1);
    }
  });

  it("move on every tick and record the direction", () => {
    const feed = syncFeed(7);
    for (let i = 0; i < 1_000; i++) {
      const before = STOCKS.map((s) => feed.getQuote(s.symbol));
      feed.tick();
      const changed = STOCKS.map((s) => feed.getQuote(s.symbol)).filter((q, j) => q !== before[j]);
      expect(changed).toHaveLength(1);
      const [q] = changed;
      const prev = before.find((b) => b.symbol === q.symbol)!;
      expect(Math.sign(q.ltp - prev.ltp)).toBe(q.dir);
      expect(q.seq).toBe(prev.seq + 1);
    }
  });
});

describe("MarketFeed subscriptions", () => {
  it("notify only the ticked symbol's subscribers", () => {
    // random() = 0 always picks the first stock (RELIANCE)
    const feed = new MarketFeed({ random: () => 0, schedule: (flush) => flush() });
    const reliance = vi.fn();
    const tcs = vi.fn();
    feed.subscribe("RELIANCE", reliance);
    feed.subscribe("TCS", tcs);

    feed.tick();

    expect(reliance).toHaveBeenCalledTimes(1);
    expect(tcs).not.toHaveBeenCalled();
  });

  it("batch many ticks into one notification per flush", () => {
    let queued: (() => void) | undefined;
    const feed = new MarketFeed({ random: () => 0, schedule: (flush) => (queued = flush) });
    const listener = vi.fn();
    feed.subscribe("RELIANCE", listener);

    for (let i = 0; i < 25; i++) feed.tick();
    expect(listener).not.toHaveBeenCalled();
    queued!();

    expect(listener).toHaveBeenCalledTimes(1);
    expect(feed.getQuote("RELIANCE").seq).toBe(25);
  });

  it("stop notifying after unsubscribe", () => {
    const feed = new MarketFeed({ random: () => 0, schedule: (flush) => flush() });
    const listener = vi.fn();
    const unsubscribe = feed.subscribe("RELIANCE", listener);
    unsubscribe();
    feed.tick();
    expect(listener).not.toHaveBeenCalled();
  });
});

describe("MarketFeed tick rate", () => {
  const totalTicks = (feed: MarketFeed) => STOCKS.reduce((n, s) => n + feed.getQuote(s.symbol).seq, 0);

  it("emits rate × seconds ticks", () => {
    const feed = syncFeed();
    feed.setRate(50);
    for (let i = 0; i < 20; i++) feed.advance(50); // 1 second in 50 ms pumps
    expect(totalTicks(feed)).toBe(50);
  });

  it("caps catch-up after a long pause at one second of ticks", () => {
    const feed = syncFeed();
    feed.setRate(100);
    feed.advance(60_000);
    expect(totalTicks(feed)).toBe(100);
  });

  it("clamps the rate to 1..MAX_TICK_RATE", () => {
    const feed = syncFeed();
    feed.setRate(10_000);
    expect(feed.getStats().rate).toBe(MAX_TICK_RATE);
    feed.setRate(0);
    expect(feed.getStats().rate).toBe(1);
    feed.setRate(NaN);
    expect(feed.getStats().rate).toBe(1);
  });
});

describe("MarketFeed quotes for several stocks", () => {
  // random() = 0 always ticks the first stock, RELIANCE
  const reliance = () => new MarketFeed({ random: () => 0, schedule: (flush) => flush() });

  it("returns the quotes in the order asked for", () => {
    const quotes = syncFeed().getQuotes(["TCS", "RELIANCE"]);
    expect(quotes.map((q) => q.symbol)).toEqual(["TCS", "RELIANCE"]);
  });

  it("returns the same array until one of its stocks ticks", () => {
    const feed = reliance();
    const set = ["RELIANCE", "TCS"] as const;
    const first = feed.getQuotes(set);
    expect(feed.getQuotes(set)).toBe(first);

    feed.tick();
    const second = feed.getQuotes(set);
    expect(second).not.toBe(first);
    expect(second[0].seq).toBe(1);
    expect(feed.getQuotes(set)).toBe(second);
  });

  it("is not invalidated by ticks of stocks outside the set", () => {
    const feed = reliance();
    const tcsOnly = feed.getQuotes(["TCS"]);
    feed.tick(); // RELIANCE
    expect(feed.getQuotes(["TCS"])).toBe(tcsOnly);
  });

  it("handles an empty set", () => {
    const feed = reliance();
    expect(feed.getQuotes([])).toEqual([]);
    expect(feed.getQuotes([])).toBe(feed.getQuotes([]));
  });

  it("gives the untouched starting quotes for hydration", () => {
    const feed = reliance();
    feed.tick();
    expect(feed.getInitialQuotes(["RELIANCE"])[0].seq).toBe(0);
  });

  it("subscribeMany hears ticks of any stock in the set, and only those", () => {
    const feed = reliance();
    const listener = vi.fn();
    const off = feed.subscribeMany(["RELIANCE", "TCS"], listener);
    feed.tick(); // RELIANCE
    expect(listener).toHaveBeenCalledTimes(1);

    const other = vi.fn();
    feed.subscribeMany(["TCS", "INFY"], other);
    feed.tick(); // RELIANCE again
    expect(other).not.toHaveBeenCalled();

    off();
    feed.tick();
    expect(listener).toHaveBeenCalledTimes(2);
  });
});

describe("MarketFeed per-tick subscription", () => {
  it("hears every tick, even when several land in one frame", () => {
    let queued: (() => void) | undefined;
    const feed = new MarketFeed({ random: () => 0, schedule: (flush) => (queued = flush) });
    const seen: number[] = [];
    const batched = vi.fn();
    feed.subscribeTicks((q) => seen.push(q.seq));
    feed.subscribe("RELIANCE", batched);

    for (let i = 0; i < 5; i++) feed.tick();
    queued!();

    expect(seen).toEqual([1, 2, 3, 4, 5]); // nothing skipped
    expect(batched).toHaveBeenCalledTimes(1); // while the UI listener got one update for the frame
  });

  it("passes the quote as it is after the tick", () => {
    const feed = new MarketFeed({ random: () => 0, schedule: (flush) => flush() });
    const quotes: { symbol: string; ltp: number }[] = [];
    feed.subscribeTicks((q) => quotes.push({ symbol: q.symbol, ltp: q.ltp }));
    feed.tick();
    expect(quotes).toEqual([{ symbol: "RELIANCE", ltp: feed.getQuote("RELIANCE").ltp }]);
  });

  it("stops after unsubscribe", () => {
    const feed = new MarketFeed({ random: () => 0, schedule: (flush) => flush() });
    const listener = vi.fn();
    const off = feed.subscribeTicks(listener);
    feed.tick();
    off();
    feed.tick();
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it("keeps ticking when a listener throws", () => {
    const feed = new MarketFeed({ random: () => 0, schedule: (flush) => flush() });
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const after = vi.fn();
    feed.subscribeTicks(() => {
      throw new Error("boom");
    });
    feed.subscribeTicks(after);

    feed.tick();
    feed.tick();

    expect(after).toHaveBeenCalledTimes(2);
    expect(feed.getQuote("RELIANCE").seq).toBe(2);
    error.mockRestore();
  });
});

describe("priceBand", () => {
  it("is ±10% of previous close on the ₹0.05 grid", () => {
    expect(priceBand(145230)).toEqual({ low: 130710, high: 159750 });
    expect(priceBand(41260)).toEqual({ low: 37135, high: 45385 });
    for (const { prevClose } of STOCKS) {
      const { low, high } = priceBand(prevClose);
      expect(low % 5).toBe(0);
      expect(high % 5).toBe(0);
      expect(low).toBeLessThan(prevClose);
      expect(high).toBeGreaterThan(prevClose);
    }
  });

  it("contains every price the feed produces", () => {
    const feed = syncFeed(99);
    for (let i = 0; i < 100_000; i++) {
      feed.tick();
    }
    for (const { symbol, prevClose } of STOCKS) {
      const { low, high } = priceBand(prevClose);
      const { ltp } = feed.getQuote(symbol);
      expect(ltp).toBeGreaterThanOrEqual(low);
      expect(ltp).toBeLessThanOrEqual(high);
    }
  });
});
