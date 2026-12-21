import type { Metadata } from "next";
import FeedControls from "@/components/market/FeedControls";
import PriceTable from "@/components/market/PriceTable";
import Panel from "@/components/ui/Panel";

export const metadata: Metadata = { title: "Markets" };

const MarketsPage = () => (
  <div className="grid items-start gap-3.5 lg:grid-cols-[minmax(0,1fr)_300px]">
    <Panel heading="Live prices" note="10 NSE stocks · change vs previous close">
      <PriceTable />
    </Panel>
    <FeedControls />
  </div>
);
export default MarketsPage;
