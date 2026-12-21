import type { Metadata } from "next";
import OrderHistory from "@/components/orders/OrderHistory";

export const metadata: Metadata = { title: "Orders" };

const OrdersPage = () => <OrderHistory />;
export default OrdersPage;
