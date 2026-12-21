import type { Metadata } from "next";
import HoldingsView from "@/components/holdings/HoldingsView";

export const metadata: Metadata = { title: "Holdings" };

const HoldingsPage = () => <HoldingsView />;
export default HoldingsPage;
