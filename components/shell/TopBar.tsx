"use client";

import { usePathname } from "next/navigation";
import FeedStatus from "@/components/market/FeedStatus";
import { NAV_ITEMS } from "@/components/shell/nav";
import WalletChip from "@/components/shell/WalletChip";

const TopBar = () => {
  const pathname = usePathname();
  // startsWith so a nested page like /orders/abc keeps its section's title
  const title = NAV_ITEMS.find(({ href }) => (href === "/" ? pathname === "/" : pathname.startsWith(href)))?.label;

  return (
    <header className="flex items-center gap-4 px-5 py-3 max-md:px-3">
      <h1 className="font-tick text-[15px] font-bold tracking-[.06em] uppercase">{title}</h1>
      <div className="ml-auto flex items-center gap-3">
        <WalletChip />
        <FeedStatus />
      </div>
    </header>
  );
};
export default TopBar;
