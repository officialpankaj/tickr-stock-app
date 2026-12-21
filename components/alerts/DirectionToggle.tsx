"use client";

import { ArrowDown, ArrowUp } from "lucide-react";
import type { Direction } from "@/lib/alerts/model";

const OPTIONS = [
  {
    value: "above",
    label: "Above",
    Icon: ArrowUp,
    active: "aria-pressed:border-up/50 aria-pressed:bg-up/13 aria-pressed:text-up",
  },
  {
    value: "below",
    label: "Below",
    Icon: ArrowDown,
    active: "aria-pressed:border-dn/50 aria-pressed:bg-dn/13 aria-pressed:text-dn",
  },
] as const;

const DirectionToggle = ({ value, onChange }: { value: Direction; onChange: (direction: Direction) => void }) => (
  <div role="group" aria-label="Alert direction" className="grid grid-cols-2">
    {OPTIONS.map(({ value: direction, label, Icon, active }) => (
      <button
        key={direction}
        type="button"
        aria-pressed={value === direction}
        onClick={() => onChange(direction)}
        className={`inline-flex items-center justify-center gap-1.5 border border-line bg-panel2 px-3 py-2 font-semibold tracking-[.08em] text-mut uppercase transition-colors first:rounded-l-lg last:rounded-r-lg last:border-l-0 hover:text-tx ${active}`}
      >
        <Icon size={13} aria-hidden />
        {label}
      </button>
    ))}
  </div>
);
export default DirectionToggle;
