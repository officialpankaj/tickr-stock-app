"use client";

import { useSyncExternalStore } from "react";
import { Moon, Sun } from "lucide-react";

type Theme = "light" | "dark";

const listeners = new Set<() => void>();

const subscribe = (cb: () => void) => {
  listeners.add(cb);
  return () => listeners.delete(cb);
};
const getTheme = () => (document.documentElement.dataset.theme as Theme) ?? "dark";

const setTheme = (theme: Theme) => {
  document.documentElement.dataset.theme = theme;
  try {
    localStorage.setItem("theme", theme);
  } catch {
    // storage blocked (private mode): the theme still applies for this visit
  }
  listeners.forEach((l) => l());
};

const OPTIONS = [
  { value: "light", label: "Light theme", Icon: Sun },
  { value: "dark", label: "Dark theme", Icon: Moon },
] as const;

const ThemeSwitch = () => {
  const theme = useSyncExternalStore(subscribe, getTheme, () => "dark");

  return (
    <div
      role="group"
      aria-label="Theme"
      className="grid gap-1 rounded-[10px] border border-line bg-bg p-1 max-md:flex max-md:p-0.5"
    >
      {OPTIONS.map(({ value, label, Icon }) => (
        <button
          key={value}
          type="button"
          aria-label={label}
          aria-pressed={theme === value}
          onClick={() => setTheme(value)}
          className="grid size-7 place-items-center rounded-[7px] border border-transparent text-mut hover:text-tx aria-pressed:border-line aria-pressed:bg-panel2 aria-pressed:text-amb"
        >
          <Icon size={15} strokeWidth={2} aria-hidden />
        </button>
      ))}
    </div>
  );
};
export default ThemeSwitch;
