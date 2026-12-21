"use client";

import { useEffect } from "react";
import { marketFeed } from "@/lib/market/feed";

/** Mounted once in the root layout, so the feed keeps ticking across page changes. */
const FeedRunner = () => {
  useEffect(() => {
    marketFeed.start();
    return marketFeed.stop;
  }, []);
  return null;
};
export default FeedRunner;
