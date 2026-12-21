import type { Metadata } from "next";
import PriceTable from "@/components/market/PriceTable";
import Panel from "@/components/ui/Panel";

export const metadata: Metadata = { title: "Markets" };

const MarketsPage = () => (
  <Panel heading="Live prices" note="10 NSE stocks · change vs previous close">
    <PriceTable />
  </Panel>
);
export default MarketsPage;
