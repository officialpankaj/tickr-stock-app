"use client";

import { useFeedStats } from "@/lib/market/useQuote";

const FeedStatus = () => {
  const { running, ticksPerSec } = useFeedStats();

  return (
    <span role="status" className="flex items-center gap-2 num text-[11px] text-mut">
      <i
        aria-hidden
        className={`size-2 rounded-full ${running ? "bg-up shadow-[0_0_8px_var(--up)]" : "bg-amb shadow-[0_0_8px_var(--amb)]"}`}
      />
      <b className={running ? "text-up" : "text-amb"}>{running ? "LIVE" : "PAUSED"}</b>
      <span className="max-sm:hidden">mock feed · {ticksPerSec.toFixed(0)} ticks/s</span>
    </span>
  );
};
export default FeedStatus;
