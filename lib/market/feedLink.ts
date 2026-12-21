import type { FeedStats, Quote } from "@/lib/market/feed";

// How browser tabs share one price feed: one tab (the leader) generates the ticks and the others
// apply them. These are the messages between them and the two browser APIs they rely on.

/** What a tab needs to know to show one stock's latest price. */
export type TickData = Pick<Quote, "symbol" | "ltp" | "dir" | "seq">;

export type Command = { rate: number } | { paused: boolean };

export type FeedMessage =
  | { type: "ticks"; ticks: TickData[] } // leader → all: ticks since the last message, in order
  | { type: "state"; state: FeedStats } // leader → all: rate, paused or running, ticks per second
  | { type: "snapshot"; quotes: TickData[]; state: FeedStats } // leader → all: in answer to a new tab's hello
  | { type: "hello" } // new tab → leader: send me the current prices
  | { type: "command"; command: Command }; // any tab → leader: change the rate or pause

/** The part of BroadcastChannel used here, so tests can swap in an in-memory one. */
export type ChannelLike = {
  postMessage(message: FeedMessage): void;
  onmessage: ((event: { data: FeedMessage }) => void) | null;
  close(): void;
};

/** The part of navigator.locks used here. `steal` takes the lock at once, `signal` cancels a wait. */
export type LocksLike = {
  request(
    name: string,
    options: { steal?: boolean; signal?: AbortSignal },
    callback: () => Promise<void>,
  ): Promise<void>;
};

export const CHANNEL_NAME = "tickr-feed";
export const LEAD_LOCK = "tickr-feed-leader";

export const browserLocks = (): LocksLike | undefined =>
  typeof navigator !== "undefined" && navigator.locks ? (navigator.locks as unknown as LocksLike) : undefined;

export const browserChannel = (): ChannelLike | undefined =>
  typeof BroadcastChannel === "undefined" ? undefined : (new BroadcastChannel(CHANNEL_NAME) as unknown as ChannelLike);
