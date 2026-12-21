import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MarketFeed } from "@/lib/market/feed";
import type { ChannelLike, LocksLike } from "@/lib/market/feedLink";
import { STOCKS } from "@/lib/market/stocks";

// Small seeded PRNG so runs are repeatable.
const seeded = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

/** Tabs talking to each other: every message goes to every other endpoint. */
const createBus = () => {
  const endpoints = new Set<ChannelLike>();
  return (): ChannelLike => {
    const endpoint: ChannelLike = {
      onmessage: null,
      postMessage: (message) => {
        for (const other of endpoints) if (other !== endpoint) other.onmessage?.({ data: structuredClone(message) });
      },
      close: () => void endpoints.delete(endpoint),
    };
    endpoints.add(endpoint);
    return endpoint;
  };
};

/** A lock manager that behaves like navigator.locks: one holder, a queue, cancel and steal. */
const createLocks = (): LocksLike => {
  let held: { reject: (error: Error) => void } | undefined;
  const queue: { grant: () => void; reject: (error: Error) => void }[] = [];
  const grantNext = () => {
    if (!held) queue.shift()?.grant();
  };

  return {
    request: (_name, options, callback) =>
      new Promise<void>((resolve, reject) => {
        const grant = () => {
          held = { reject };
          void callback().then(() => {
            if (held?.reject === reject) {
              held = undefined;
              resolve();
              grantNext();
            } else {
              resolve(); // it was stolen: already rejected, nothing more to do
            }
          });
        };

        if (options.steal) {
          held?.reject(new Error("stolen"));
          held = undefined;
          return grant();
        }
        if (!held) return grant();

        const waiter = { grant, reject };
        queue.push(waiter);
        options.signal?.addEventListener("abort", () => {
          const at = queue.indexOf(waiter);
          if (at >= 0) {
            queue.splice(at, 1);
            reject(new Error("cancelled"));
          }
        });
      }),
  };
};

const flush = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

describe("one feed shared by several tabs", () => {
  const page = {
    visibilityState: "visible" as "visible" | "hidden",
    lastHandler: undefined as (() => void) | undefined,
  };
  let tab = 0;
  let channel: ReturnType<typeof createBus>;
  let locks: LocksLike;

  /** A tab joins the feed; `visible` says whether it is the tab being looked at. */
  const onVisible = new Map<MarketFeed, () => void>(); // each tab hears only its own page's visibility change
  const open = async (visible = true) => {
    page.visibilityState = visible ? "visible" : "hidden";
    const feed = new MarketFeed({ random: seeded(++tab), schedule: (flush) => flush(), channel, locks: () => locks });
    feed.connect();
    onVisible.set(feed, page.lastHandler!);
    await flush();
    return feed;
  };
  /** The user switches to a tab that was in the background. */
  const switchToTab = (feed: MarketFeed) => {
    page.visibilityState = "visible";
    onVisible.get(feed)!();
  };

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["setInterval", "clearInterval"] }); // no real pumps: the tests drive time
    vi.stubGlobal("window", { addEventListener: () => {}, removeEventListener: () => {} });
    vi.stubGlobal("document", {
      get visibilityState() {
        return page.visibilityState;
      },
      addEventListener: (_type: string, handler: () => void) => void (page.lastHandler = handler),
      removeEventListener: () => {},
    });
    onVisible.clear();
    tab = 0;
    channel = createBus();
    locks = createLocks();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  const samePrices = (a: MarketFeed, b: MarketFeed) => {
    for (const { symbol } of STOCKS) expect(b.getQuote(symbol)).toEqual(a.getQuote(symbol));
  };

  it("the first tab leads and later tabs follow", async () => {
    const a = await open();
    const b = await open(false);
    const c = await open(false);
    expect([a.isLeader, b.isLeader, c.isLeader]).toEqual([true, false, false]);
  });

  it("followers show exactly the leader's prices", async () => {
    const a = await open();
    const b = await open(false);
    a.advance(1000);
    samePrices(a, b);
    expect(STOCKS.some(({ symbol }) => a.getQuote(symbol).seq > 0)).toBe(true);
  });

  it("followers hear every tick the leader makes, in order", async () => {
    const a = await open();
    const b = await open(false);
    const made: string[] = [];
    const heard: string[] = [];
    a.subscribeTicks((q) => made.push(`${q.symbol}:${q.ltp}:${q.seq}`));
    b.subscribeTicks((q) => heard.push(`${q.symbol}:${q.ltp}:${q.seq}`));

    a.advance(1000);
    a.advance(1000);

    expect(made.length).toBeGreaterThan(10);
    expect(heard).toEqual(made);
  });

  it("followers' views are told when prices arrive", async () => {
    const a = await open();
    const b = await open(false);
    const listener = vi.fn();
    b.subscribeMany(
      STOCKS.map((x) => x.symbol),
      listener,
    );

    for (let i = 0; i < 20; i++) a.tick();
    a.advance(0); // sends the batch

    expect(listener).toHaveBeenCalled();
    samePrices(a, b);
  });

  it("a tab opened later gets the current prices straight away", async () => {
    const a = await open();
    a.advance(1000);
    a.advance(1000);
    const late = await open(false);
    samePrices(a, late);
  });

  it("the rate and pause are shared, whichever tab changes them", async () => {
    const a = await open();
    const b = await open(false);

    b.setRate(50); // asked of a follower: the leader applies it and tells everyone
    expect([a.getStats().rate, b.getStats().rate]).toEqual([50, 50]);

    b.pause();
    expect([a.getStats().running, b.getStats().running]).toEqual([false, false]);
    a.resume();
    expect([a.getStats().running, b.getStats().running]).toEqual([true, true]);
    a.setRate(5000);
    expect(b.getStats().rate).toBe(200);
  });

  it("a new tab joins with the rate and pause already in effect", async () => {
    const a = await open();
    a.setRate(100);
    a.pause();
    const late = await open(false);
    expect(late.getStats()).toMatchObject({ rate: 100, running: false });
  });

  it("when the leader closes, another tab takes over from the same prices", async () => {
    const a = await open();
    const b = await open(false);
    const c = await open(false);
    a.advance(1000);
    const before = b.getQuote("TCS");

    a.disconnect();
    await flush();
    expect(b.isLeader).toBe(true);
    expect(b.getQuote("TCS")).toEqual(before); // nothing lost in the hand-over

    b.advance(1000);
    samePrices(b, c);
    expect(c.isLeader).toBe(false);
  });

  it("the tab you switch to takes the lead, and the old leader follows it", async () => {
    const a = await open(); // visible, leads
    const b = await open(false); // in the background, follows
    a.advance(1000);

    switchToTab(b);
    await flush();
    expect([a.isLeader, b.isLeader]).toEqual([false, true]);

    b.advance(1000);
    samePrices(b, a);
  });

  it("a tab that lost the lead takes it back if the new leader goes away", async () => {
    const a = await open();
    const b = await open(false);
    switchToTab(b);
    await flush();
    expect(b.isLeader).toBe(true);

    b.disconnect();
    await flush();
    expect(a.isLeader).toBe(true);
  });

  it("only one tab leads at a time, however the lead moves", async () => {
    const tabs = [await open(), await open(false), await open(false)];
    switchToTab(tabs[1]);
    await flush();
    tabs[1].disconnect();
    await flush();
    expect(tabs.filter((t) => t.isLeader)).toHaveLength(1);
  });

  it("survives being connected, disconnected and connected again", async () => {
    const a = await open();
    a.disconnect();
    a.connect();
    await flush();
    expect(a.isLeader).toBe(true);
    a.advance(1000);
    expect(STOCKS.some(({ symbol }) => a.getQuote(symbol).seq > 0)).toBe(true);
  });

  it("a tab that can't coordinate with others simply runs its own feed", async () => {
    const lone = new MarketFeed({
      random: seeded(1),
      schedule: (flush) => flush(),
      channel: () => undefined,
      locks: () => undefined,
    });
    lone.connect();
    await flush();
    expect(lone.isLeader).toBe(true);
    lone.setRate(20);
    lone.advance(1000);
    expect(lone.getStats().rate).toBe(20);
    expect(STOCKS.some(({ symbol }) => lone.getQuote(symbol).seq > 0)).toBe(true);
  });
});
