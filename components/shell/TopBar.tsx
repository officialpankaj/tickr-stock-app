import { Suspense } from "react";
import FeedStatus from "@/components/market/FeedStatus";
import PageTitle from "@/components/shell/PageTitle";
import WalletChip from "@/components/shell/WalletChip";

const TopBar = () => (
  <header className="flex items-center gap-4 px-5 py-3 max-md:px-3">
    <h1 className="font-tick text-[15px] font-bold tracking-[.06em] uppercase">
      <Suspense fallback={null}>
        <PageTitle />
      </Suspense>
    </h1>
    <div className="ml-auto flex items-center gap-3">
      <WalletChip />
      <FeedStatus />
    </div>
  </header>
);
export default TopBar;
