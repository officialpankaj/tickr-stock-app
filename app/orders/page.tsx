import type { Metadata } from "next";
import Panel from "@/components/ui/Panel";

export const metadata: Metadata = { title: "Orders" };

const OrdersPage = () => (
  <Panel>
    <p className="num text-mut">Nothing here yet.</p>
  </Panel>
);
export default OrdersPage;
