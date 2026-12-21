"use client";

import { usePathname } from "next/navigation";
import FeedStatus from "@/components/market/FeedStatus";
import { NAV_ITEMS } from "@/components/shell/nav";

const TopBar = () => {
  const pathname = usePathname();
  const title = NAV_ITEMS.find(({ href }) => href === pathname)?.label;

  return (
    <header className="flex items-center gap-4 px-5 py-3 max-md:px-3">
      <h1 className="font-tick text-[15px] font-bold tracking-[.06em] uppercase">{title}</h1>
      <FeedStatus />
    </header>
  );
};
export default TopBar;
