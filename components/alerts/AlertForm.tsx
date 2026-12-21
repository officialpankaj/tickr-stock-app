"use client";

import { useId, useRef, useState, type FormEvent } from "react";
import DirectionToggle from "@/components/alerts/DirectionToggle";
import { quoteDisplay } from "@/components/market/quoteDisplay";
import Button from "@/components/ui/Button";
import Panel from "@/components/ui/Panel";
import { checkTarget, type Direction } from "@/lib/alerts/model";
import { alertStore } from "@/lib/alerts/store";
import { priceBand } from "@/lib/market/feed";
import { formatMoney } from "@/lib/market/money";
import { STOCK_BY_SYMBOL, STOCKS, type StockSymbol } from "@/lib/market/stocks";
import { useQuote } from "@/lib/market/useQuote";

const LABEL = "text-[10px] font-semibold tracking-[.08em] text-mut uppercase";

/** Creates an alert. The target is checked live against the current price and today's range. */
const AlertForm = () => {
  const ids = { stock: useId(), target: useId(), error: useId() };
  const [symbol, setSymbol] = useState<StockSymbol>(STOCKS[0].symbol);
  const [direction, setDirection] = useState<Direction>("above");
  const [text, setText] = useState("");
  const [submitError, setSubmitError] = useState<string | null>(null);

  const quote = useQuote(symbol);
  const { price, pct, tone, flash } = quoteDisplay(quote);
  const { low, high } = priceBand(STOCK_BY_SYMBOL[symbol].prevClose);

  const checked = checkTarget(text, symbol, direction, quote.ltp);
  // stay quiet until something is typed; the button is disabled until the target is valid
  const error = submitError ?? (text.trim() && !checked.ok ? checked.error : null);

  // set once an alert is saved, until the form is edited again, so a double-click makes one alert
  const saved = useRef(false);

  const edit = (change: () => void) => {
    saved.current = false;
    change();
    setSubmitError(null);
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!checked.ok || saved.current) return;
    // checked again against the price at this moment, in case it moved while the form was open
    const result = alertStore.create({ symbol, direction, targetText: text });
    if (!result.ok) return setSubmitError(result.error);
    saved.current = true;
    setText("");
  };

  return (
    <Panel heading="New alert" note="fires once, when the price reaches the target">
      <form onSubmit={submit} noValidate className="grid gap-3">
        <div className="grid gap-1.5">
          <label htmlFor={ids.stock} className={LABEL}>
            Stock
          </label>
          <select
            id={ids.stock}
            value={symbol}
            onChange={(e) =>
              edit(() => {
                setSymbol(e.target.value as StockSymbol);
                setText(""); // a target for one stock means nothing for another
              })
            }
            className="rounded-lg border border-line bg-bg px-2.5 py-2 text-[12.5px] outline-none focus:border-mut"
          >
            {STOCKS.map((s) => (
              <option key={s.symbol} value={s.symbol}>
                {s.symbol} · {s.name}
              </option>
            ))}
          </select>
        </div>

        <DirectionToggle value={direction} onChange={(d) => edit(() => setDirection(d))} />

        <div className="flex items-baseline justify-between border-t border-line pt-2.5">
          <span className={LABEL}>Current price</span>
          <span className="flex items-baseline gap-2 num">
            <b key={quote.seq} className={`text-[15px] font-semibold ${flash ?? ""}`}>
              ₹{price}
            </b>
            <span className={`text-[12px] ${tone}`}>{pct}</span>
          </span>
        </div>

        <div className="grid gap-1.5">
          <label htmlFor={ids.target} className={LABEL}>
            Target price
          </label>
          <div className="relative">
            <span aria-hidden className="absolute top-1/2 left-2.5 -translate-y-1/2 num text-mut">
              ₹
            </span>
            <input
              id={ids.target}
              value={text}
              inputMode="decimal"
              autoComplete="off"
              spellCheck={false}
              placeholder={price}
              aria-invalid={error !== null}
              aria-describedby={error ? ids.error : undefined}
              onChange={(e) => edit(() => setText(e.target.value))}
              className="w-full rounded-lg border border-line bg-bg py-2 pr-2.5 pl-6 num text-[13px] outline-none placeholder:text-mut/60 focus:border-mut aria-invalid:border-dn max-sm:text-[16px]"
            />
          </div>
          {error ? (
            <p id={ids.error} role="alert" className="text-[11.5px] text-dn">
              {error}
            </p>
          ) : (
            <p className="text-[11px] text-mut">
              Today&apos;s range {formatMoney(low)} – {formatMoney(high)}
            </p>
          )}
        </div>

        <Button type="submit" variant="primary" disabled={!checked.ok} className="w-full justify-center py-2.5">
          Create alert
        </Button>
      </form>
    </Panel>
  );
};
export default AlertForm;
