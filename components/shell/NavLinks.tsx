"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { NAV_ITEMS } from "@/components/shell/nav";

const isActive = (href: string, pathname: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

/** The links, highlighting the one for `pathname` (none when it isn't known yet). */
export const NavList = ({ pathname }: { pathname: string | null }) => (
  <ul className="grid gap-1 max-md:flex">
    {NAV_ITEMS.map(({ href, label, icon: Icon }) => (
      <li key={href}>
        <Link
          href={href}
          aria-label={label}
          title={label}
          aria-current={pathname !== null && isActive(href, pathname) ? "page" : undefined}
          className="grid size-7 place-items-center rounded-[7px] border border-transparent text-mut hover:text-tx aria-[current=page]:border-up/35 aria-[current=page]:bg-up/12 aria-[current=page]:text-up"
        >
          <Icon size={15} strokeWidth={2} aria-hidden />
        </Link>
      </li>
    ))}
  </ul>
);

// Reading the URL is isolated here so pages with dynamic params (/orders/[id]) can still prerender the shell.
const NavLinks = () => <NavList pathname={usePathname()} />;
export default NavLinks;
