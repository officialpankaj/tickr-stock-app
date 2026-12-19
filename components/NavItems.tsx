"use client";

import { NAV_ITEMS } from "@/lib/constants";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { usePathname } from "next/navigation";

const NavItems = () => {
  const pathname = usePathname();

  const isActive = (path: string) => {
    if (path === "/") return pathname === "/";

    return pathname.startsWith(path);
  };

  return (
    <ul className="flex flex-col gap-3 p-2 font-medium sm:flex-row sm:gap-10">
      {NAV_ITEMS.map(({ label, href }) => (
        <li key={href}>
          <Link
            href={href}
            className={cn("transition-colors hover:text-yellow-500", { "text-gray-100": isActive(href) })}
          >
            {label}
          </Link>
        </li>
      ))}
    </ul>
  );
};
export default NavItems;