"use client";

import { marketFeed, MAX_TICK_RATE } from "@/lib/market/feed";
import { useFeedStats } from "@/lib/market/useQuote";
import Panel from "@/components/ui/Panel";

const PRESETS = [1, 10, 50, 100, 200];

const chip =
  "rounded-lg border border-line bg-panel2 px-2.5 py-1 font-semibold text-mut hover:border-mut hover:text-tx aria-pressed:border-up/50 aria-pressed:bg-up/12 aria-pressed:text-up";

/** Debug panel: change the tick rate live or pause the feed. */
const FeedControls = () => {
  const { running, rate } = useFeedStats();

  return (
    <Panel heading="Feed" note="debug · ticks per second across all stocks">
      <div className="grid gap-3">
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Tick rate presets">
          {PRESETS.map((p) => (
            <button
              key={p}
              type="button"
              aria-pressed={rate === p}
              onClick={() => marketFeed.setRate(p)}
              className={`num ${chip}`}
            >
              {p}/s
            </button>
          ))}
        </div>

        <label className="grid gap-1.5 text-[11px] text-mut">
          <span>
            Tick rate <b className="num text-tx">{rate}/s</b>
          </span>
          <input
            type="range"
            min={1}
            max={MAX_TICK_RATE}
            value={rate}
            onChange={(e) => marketFeed.setRate(Number(e.target.value))}
            className="accent-(--up)"
          />
        </label>

        <button
          type="button"
          onClick={running ? marketFeed.pause : marketFeed.resume}
          className={`justify-self-start ${chip} ${running ? "" : "border-amb/50 text-amb"}`}
        >
          {running ? "Pause feed" : "Resume feed"}
        </button>
      </div>
    </Panel>
  );
};
export default FeedControls;
