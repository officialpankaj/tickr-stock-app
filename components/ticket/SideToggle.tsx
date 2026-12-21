"use client";

import type { Side } from "@/lib/account/model";

const OPTIONS: { value: Side; label: string; active: string }[] = [
  { value: "buy", label: "Buy", active: "aria-pressed:border-up/50 aria-pressed:bg-up/13 aria-pressed:text-up" },
  { value: "sell", label: "Sell", active: "aria-pressed:border-dn/50 aria-pressed:bg-dn/13 aria-pressed:text-dn" },
];

const SideToggle = ({ value, onChange }: { value: Side; onChange: (side: Side) => void }) => (
  <div role="group" aria-label="Order side" className="grid grid-cols-2">
    {OPTIONS.map(({ value: side, label, active }) => (
      <button
        key={side}
        type="button"
        aria-pressed={value === side}
        onClick={() => onChange(side)}
        className={`border border-line bg-panel2 px-3 py-2 font-semibold tracking-[.08em] text-mut uppercase transition-colors first:rounded-l-lg last:rounded-r-lg last:border-l-0 hover:text-tx ${active}`}
      >
        {label}
      </button>
    ))}
  </div>
);
export default SideToggle;
