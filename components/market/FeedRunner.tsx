"use client";

import { useEffect } from "react";
import { marketFeed } from "@/lib/market/feed";

/** Mounted once in the root layout, so this tab joins the shared feed and keeps it across page changes. */
const FeedRunner = () => {
  useEffect(() => {
    marketFeed.connect();
    return marketFeed.disconnect;
  }, []);
  return null;
};
export default FeedRunner;
