import type { Metadata } from "next";
import { Suspense } from "react";
import OrderConfirmation, { OrderSkeleton } from "@/components/orders/OrderConfirmation";

export const metadata: Metadata = { title: "Order confirmation" };

// The order id comes from the URL, which is only known per request, so it streams in behind a skeleton.
const OrderPage = () => (
  <Suspense fallback={<OrderSkeleton />}>
    <OrderConfirmation />
  </Suspense>
);
export default OrderPage;
