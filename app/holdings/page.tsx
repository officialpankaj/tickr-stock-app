import type { Metadata } from "next";
import Panel from "@/components/ui/Panel";

export const metadata: Metadata = { title: "Holdings" };

const HoldingsPage = () => (
  <Panel>
    <p className="num text-mut">Nothing here yet.</p>
  </Panel>
);
export default HoldingsPage;
