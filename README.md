# Tickr

A simulated trading app for 10 NSE stocks: live prices from an in-browser mock feed, watchlists, a Buy/Sell ticket with a wallet, holdings with live P&L, and price alerts.

There is no backend. Everything runs in the browser and is saved in `localStorage`, so it survives reloads and stays in sync across tabs.

**Stack:** Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, Base UI, dnd-kit, Vitest.

![Markets](docs/screenshots/markets.jpg)

## Features

| Feature             | What it does                                                                                                                                                                    |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Live prices**     | All 10 stocks tick continuously, with a green or red flash on each update. The tick rate is configurable (a constant, plus a live slider on the Markets page).                  |
| **Watchlists**      | Create, rename and delete lists. Add stocks from a picker, reorder by drag or keyboard, and remove them. Everything persists and syncs across tabs.                             |
| **Buy/Sell ticket** | Opens pre-filled from a watchlist or holdings row. Live price and order value, inline validation, a wallet that starts at ₹10,00,000, a confirmation page and an order history. |
| **Holdings**        | Quantity, average cost, LTP, value and P&L in ₹ and %, with a summary on top. Sortable by P&L, symbol or value. Updates live.                                                   |
| **Price alerts**    | Set an above or below target on any stock. A toast appears on any page when the live price reaches it. Alerts fire once, and active and triggered ones are listed with delete.  |

<details>
<summary>More screenshots</summary>

**Watchlists**

![Watchlists](docs/screenshots/watchlists.jpg)

**Buy/Sell ticket**

![Ticket](docs/screenshots/ticket.jpg)

**Holdings**

![Holdings](docs/screenshots/holdings.jpg)

**Alerts**

![Alerts](docs/screenshots/alerts.jpg)

</details>

## Run it

You need Node 20.9 or newer and [pnpm](https://pnpm.io). No environment variables.

```bash
pnpm install
pnpm dev        # http://localhost:3000
```

Other scripts:

```bash
pnpm test       # unit tests (Vitest)
pnpm lint       # ESLint
pnpm build      # production build
pnpm start      # serve the production build
```

## Key design decisions

- **Money is whole paise.** Prices, balances, order values and P&L are integers (₹1 = 100) and only become rupees when displayed, so there is no floating-point drift. Prices move in ₹0.05 steps like NSE. Prices typed by the user are parsed from text without floats, and selling part of a holding reduces the invested amount in proportion with exact integer maths.
- **One mock feed, outside React.** `lib/market/feed.ts` generates ticks on a timer, keeps the latest quote per stock, and notifies per-stock subscribers once per animation frame. Components read it through `useSyncExternalStore`, so a tick re-renders only the cells for that stock. Prices stay within ±10% of the previous close, and the latest prices survive a reload.
- **One feed across tabs.** Every open tab shows the same prices. One tab (the leader) generates the ticks and broadcasts them over a `BroadcastChannel`; the others apply them. The leader is chosen with the Web Locks API and is the tab being looked at, because browsers throttle timers in background tabs. If the leader closes, a waiting tab takes over from the prices it already has. The tick rate and pause are shared too. Without those APIs a tab falls back to running its own feed.
- **Alerts see every tick.** The UI gets one update per frame, so alerts use a separate per-tick subscription: a price that crosses a target and comes back within one frame still fires. Firing is atomic and one-shot. Storage is re-read, the alert is marked triggered, and it is written once, so a deleted or already-fired alert never fires, even from a stale tab.
- **Persistence behind one small base class.** `lib/storage/persistedStore.ts` is shared by watchlists, the account and alerts. Keys are versioned, stored data is validated and repaired on load, every edit starts from a fresh read, and the `storage` event keeps other tabs in sync. Skeletons show until stored data is read, so there is no flash of an empty state and no hydration mismatch.
- **Orders are atomic.** Wallet, holdings and order history are one record, so a trade is a single write. The price comes from the feed at the moment of submit, not from the number on screen. A per-ticket order id makes a double-click place one order, and because the balance is re-read before validating, two tabs can't spend the same money.
- **Holdings read all prices in one place.** A single hook reads the quotes of every held stock, so the rows, the totals and the sort order come from the same prices, and the summary always equals the sum of the rows. Rows are memoised so a tick repaints only rows whose numbers changed. Reordering is animated with transforms only, and the order pauses while you point at a row so a click can't land on a different stock.
- **Accessibility basics.** Reordering works from the keyboard, with screen-reader announcements. Dialogs, popovers and toasts are Base UI primitives, sortable headers expose `aria-sort`, and focus rings and reduced-motion are respected.
- **Next.js 16 Cache Components.** Anything that reads the URL (`usePathname`, `useParams`) sits behind `<Suspense>`, so the app shell still prerenders, including the dynamic `/orders/[id]` route.
- **Dense, calm UI.** A dark terminal-style theme with a light theme, theme colours as CSS variables, tabular monospace numbers so columns don't jump, and a phone layout that drops secondary columns.

## Performance

Measured with all 10 stocks held, in a Chromium-based browser on a 100 Hz display:

| Tick rate | 95th-percentile frame | Slowest frame | Frames over 33 ms |
| --------- | --------------------- | ------------- | ----------------- |
| 100/s     | 14 ms                 | 34.8 ms       | 1 of 586          |
| 200/s     | 14 ms                 | 21 ms         | 0 of 583          |

Only the rows whose stock ticked changed in the DOM, and the summary matched the sum of the rows on every frame checked (1,171 frames across both rates).

To see it yourself, set the tick rate on the Markets page and turn on **Paint flashing** in Chrome DevTools (Rendering). Only the changed cells flash.

## Testing

`pnpm test` runs 172 unit tests across 10 files. They cover:

- price parsing and formatting, and the feed (price limits, per-stock and per-tick subscriptions, tick rate)
- sharing the feed between tabs: one leader, followers seeing identical prices and every tick, shared rate and pause, hand-over when the leader closes, and the visible tab taking the lead
- watchlist, account and alert logic: validation, persistence, repair of bad stored data, and two tabs editing at once
- order rules: balance and holding checks, exact totals over many orders, double submits
- holdings totals, sorting and the paused order
- alert firing: once only, simultaneous alerts, a deleted alert staying silent

Each scenario in the assignment was also tried by hand in a real browser, including a second tab.

## Assumptions and limits

- A sell credits the wallet at the executed price. There are no fees, margin or short selling.
- Prices, the tick rate, watchlists, the wallet, orders, holdings and alerts are all shared between open tabs. An alert that fires shows its toast in the tab that sees it first, normally the one you are looking at.
- Alerts are only checked while the app is open and the feed is running. A new alert must sit on the correct side of the current price and inside the day's ±10% range, otherwise it would fire at once or never.
- "Reset demo account" on the Orders page puts the wallet back to ₹10,00,000 and clears holdings and orders. Watchlists and alerts can be deleted in their own screens.
- Starting prices are indicative. Change and change % are measured against each stock's previous close.

## Project structure

```
app/                 routes: / (markets), /watchlists, /holdings, /orders, /orders/[id], /alerts
components/          one folder per feature: alerts, holdings, market, orders, shell, ticket, ui, watchlists
lib/
  market/            stock list, money helpers, the mock feed, useQuote hooks
  storage/           the shared localStorage + tab-sync base class
  watchlists/        } each has model.ts (pure logic, tested), store.ts and a hook
  account/           } wallet, holdings and orders
  holdings/          } rows, totals and sorting
  alerts/            }
  ticket/, toast.ts  open-the-ticket state and the toast manager
docs/screenshots/    images used in this README
```
