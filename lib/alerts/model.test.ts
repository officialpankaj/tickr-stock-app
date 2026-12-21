import { describe, expect, it } from "vitest";
import {
  checkTarget,
  crossed,
  describeAlert,
  hasCrossed,
  isActive,
  sanitizeAlerts,
  splitAlerts,
  triggerCrossed,
  type Alert,
} from "@/lib/alerts/model";
import { priceBand } from "@/lib/market/feed";
import { STOCK_BY_SYMBOL } from "@/lib/market/stocks";

const alert = (over: Partial<Alert> = {}): Alert => ({
  id: "a1",
  symbol: "RELIANCE",
  direction: "above",
  target: 146000,
  createdAt: 1000,
  ...over,
});

describe("crossed", () => {
  it("fires an 'above' alert at or over the target", () => {
    const a = alert({ direction: "above", target: 146000 });
    expect(crossed(a, 145995)).toBe(false);
    expect(crossed(a, 146000)).toBe(true);
    expect(crossed(a, 146005)).toBe(true);
  });

  it("fires a 'below' alert at or under the target", () => {
    const a = alert({ direction: "below", target: 144000 });
    expect(crossed(a, 144005)).toBe(false);
    expect(crossed(a, 144000)).toBe(true);
    expect(crossed(a, 143995)).toBe(true);
  });
});

describe("checkTarget", () => {
  const ltp = 145230; // RELIANCE, ₹1,452.30
  const { low, high } = priceBand(STOCK_BY_SYMBOL.RELIANCE.prevClose);

  it("accepts a target on the correct side, inside the range", () => {
    expect(checkTarget("1460", "RELIANCE", "above", ltp)).toEqual({ ok: true, target: 146000 });
    expect(checkTarget("1,445.05", "RELIANCE", "below", ltp)).toEqual({ ok: true, target: 144505 });
  });

  it("rejects a target the price has already passed, or sits exactly on", () => {
    expect(checkTarget("1450", "RELIANCE", "above", ltp)).toEqual({
      ok: false,
      error: "Must be above the current price ₹1,452.30",
    });
    expect(checkTarget("1455", "RELIANCE", "below", ltp)).toEqual({
      ok: false,
      error: "Must be below the current price ₹1,452.30",
    });
    expect(checkTarget("1452.30", "RELIANCE", "above", ltp).ok).toBe(false);
    expect(checkTarget("1452.30", "RELIANCE", "below", ltp).ok).toBe(false);
  });

  it("rejects targets the feed can never reach", () => {
    const error = "Outside today's range ₹1,307.10 – ₹1,597.50";
    expect(checkTarget("1600", "RELIANCE", "above", ltp)).toEqual({ ok: false, error });
    expect(checkTarget("1300", "RELIANCE", "below", ltp)).toEqual({ ok: false, error });
  });

  it("allows the edges of the range", () => {
    expect(checkTarget("1597.50", "RELIANCE", "above", ltp)).toEqual({ ok: true, target: high });
    expect(checkTarget("1307.10", "RELIANCE", "below", ltp)).toEqual({ ok: true, target: low });
    expect(checkTarget("1597.55", "RELIANCE", "above", ltp).ok).toBe(false);
    expect(checkTarget("1307.05", "RELIANCE", "below", ltp).ok).toBe(false);
  });

  it("passes on the price parser's errors", () => {
    expect(checkTarget("", "RELIANCE", "above", ltp)).toEqual({ ok: false, error: "Enter a price" });
    expect(checkTarget("abc", "RELIANCE", "above", ltp)).toEqual({ ok: false, error: "Price must be a number" });
    expect(checkTarget("-5", "RELIANCE", "below", ltp)).toEqual({ ok: false, error: "Price must be more than 0" });
    expect(checkTarget("1460.123", "RELIANCE", "above", ltp)).toEqual({
      ok: false,
      error: "Use at most 2 decimal places",
    });
  });
});

describe("triggerCrossed", () => {
  it("fires an alert once the price reaches it, recording when and at what price", () => {
    const result = triggerCrossed([alert()], "RELIANCE", 146005, 5000);
    expect(result.fired).toEqual([{ ...alert(), triggeredAt: 5000, triggeredPrice: 146005 }]);
    expect(result.alerts).toEqual(result.fired);
  });

  it("returns the same array when nothing fires", () => {
    const alerts = [alert()];
    const result = triggerCrossed(alerts, "RELIANCE", 145000, 5000);
    expect(result.alerts).toBe(alerts);
    expect(result.fired).toEqual([]);
  });

  it("only looks at the stock that ticked", () => {
    const alerts = [alert({ id: "x", symbol: "TCS", target: 100 })];
    expect(triggerCrossed(alerts, "RELIANCE", 999999, 5000).fired).toEqual([]);
  });

  it("fires every alert a price reaches, together", () => {
    const alerts = [
      alert({ id: "a", target: 146000 }),
      alert({ id: "b", target: 146000 }), // an identical one
      alert({ id: "c", target: 145500 }),
      alert({ id: "d", target: 147000 }), // not reached
      alert({ id: "e", direction: "below", target: 144000 }), // wrong direction
    ];
    const { fired, alerts: next } = triggerCrossed(alerts, "RELIANCE", 146050, 7);
    expect(fired.map((a) => a.id)).toEqual(["a", "b", "c"]);
    expect(next.filter(isActive).map((a) => a.id)).toEqual(["d", "e"]);
  });

  it("never fires an alert twice", () => {
    const first = triggerCrossed([alert()], "RELIANCE", 146005, 5000);
    const again = triggerCrossed(first.alerts, "RELIANCE", 147000, 6000);
    expect(again.fired).toEqual([]);
    expect(again.alerts).toBe(first.alerts);
    expect(again.alerts[0].triggeredAt).toBe(5000);
  });

  it("does not change the alerts it was given", () => {
    const alerts = [alert()];
    triggerCrossed(alerts, "RELIANCE", 146005, 5000);
    expect(alerts).toEqual([alert()]);
  });
});

describe("hasCrossed", () => {
  it("is a quick yes or no for one stock's tick", () => {
    const alerts = [alert(), alert({ id: "t", symbol: "TCS", target: 100 })];
    expect(hasCrossed(alerts, "RELIANCE", 146000)).toBe(true);
    expect(hasCrossed(alerts, "RELIANCE", 145000)).toBe(false);
    expect(hasCrossed(alerts, "INFY", 999999)).toBe(false);
  });

  it("ignores alerts that already fired", () => {
    const fired = [alert({ triggeredAt: 1, triggeredPrice: 146000 })];
    expect(hasCrossed(fired, "RELIANCE", 150000)).toBe(false);
  });
});

describe("splitAlerts", () => {
  it("separates active from triggered, newest first", () => {
    const alerts = [
      alert({ id: "old", createdAt: 1 }),
      alert({ id: "new", createdAt: 9 }),
      alert({ id: "fired-early", createdAt: 2, triggeredAt: 10, triggeredPrice: 1 }),
      alert({ id: "fired-late", createdAt: 3, triggeredAt: 20, triggeredPrice: 1 }),
    ];
    const { active, triggered } = splitAlerts(alerts);
    expect(active.map((a) => a.id)).toEqual(["new", "old"]);
    expect(triggered.map((a) => a.id)).toEqual(["fired-late", "fired-early"]);
  });
});

describe("describeAlert", () => {
  it("reads naturally", () => {
    expect(describeAlert(alert())).toBe("Above ₹1,460.00");
    expect(describeAlert(alert({ direction: "below", target: 144005 }))).toBe("Below ₹1,440.05");
  });
});

describe("sanitizeAlerts", () => {
  it("returns null unless the data is an array", () => {
    for (const raw of [null, "x", {}, 5]) expect(sanitizeAlerts(raw)).toBeNull();
  });

  it("keeps valid alerts, active and triggered, as they are", () => {
    const list = [alert(), alert({ id: "b", triggeredAt: 5, triggeredPrice: 146005 })];
    expect(sanitizeAlerts(JSON.parse(JSON.stringify(list)))).toEqual(list);
    expect(sanitizeAlerts([])).toEqual([]);
  });

  it("drops entries that make no sense", () => {
    const out = sanitizeAlerts([
      null,
      "x",
      { ...alert(), id: "" },
      { ...alert({ id: "ok" }) },
      { ...alert({ id: "ok" }) }, // repeated id
      { ...alert({ id: "sym" }), symbol: "NOPE" },
      { ...alert({ id: "dir" }), direction: "sideways" },
      { ...alert({ id: "t0" }), target: 0 },
      { ...alert({ id: "tf" }), target: 1.5 },
      { ...alert({ id: "half" }), triggeredAt: 5 }, // fired, but no price
      { ...alert({ id: "bad-price" }), triggeredAt: 5, triggeredPrice: -1 },
    ]);
    expect(out?.map((a) => a.id)).toEqual(["ok"]);
  });

  it("drops stray fields", () => {
    const [clean] = sanitizeAlerts([{ ...alert(), extra: "x" }])!;
    expect(clean).toEqual(alert());
  });
});
