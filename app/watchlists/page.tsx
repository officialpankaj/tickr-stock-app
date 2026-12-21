import type { Metadata } from "next";
import WatchlistsView from "@/components/watchlists/WatchlistsView";

export const metadata: Metadata = { title: "Watchlists" };

const WatchlistsPage = () => <WatchlistsView />;
export default WatchlistsPage;
