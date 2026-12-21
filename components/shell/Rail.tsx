"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import ThemeSwitch from "@/components/shell/ThemeSwitch";
import { NAV_ITEMS } from "@/components/shell/nav";

const Rail = () => {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Main"
      className="sticky top-0 z-20 flex h-screen flex-col items-center gap-3.5 border-r border-line bg-panel py-3.5 max-md:h-auto max-md:flex-row max-md:border-r-0 max-md:border-b max-md:px-3 max-md:py-2"
    >
      <Link href="/" aria-label="Tickr home" className="grid gap-[3px]">
        <i className="block h-1 w-5 rounded-sm bg-up" />
        <i className="block h-1 w-3.5 rounded-sm bg-tx" />
        <i className="block h-1 w-5 rounded-sm bg-dn" />
      </Link>

      <ul className="grid gap-1 max-md:flex">
        {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
          const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
          return (
            <li key={href}>
              <Link
                href={href}
                aria-label={label}
                title={label}
                aria-current={active ? "page" : undefined}
                className="grid size-7 place-items-center rounded-[7px] border border-transparent text-mut hover:text-tx aria-[current=page]:border-up/35 aria-[current=page]:bg-up/12 aria-[current=page]:text-up"
              >
                <Icon size={15} strokeWidth={2} aria-hidden />
              </Link>
            </li>
          );
        })}
      </ul>

      <span className="flex-1" />
      <ThemeSwitch />
    </nav>
  );
};
export default Rail;
