"use client";

import { usePathname } from "next/navigation";
import { NAV_ITEMS } from "@/components/shell/nav";

/** The current section's name; startsWith so a nested page like /orders/abc keeps its section's title. */
const PageTitle = () => {
  const pathname = usePathname();
  return NAV_ITEMS.find(({ href }) => (href === "/" ? pathname === "/" : pathname.startsWith(href)))?.label ?? null;
};
export default PageTitle;
