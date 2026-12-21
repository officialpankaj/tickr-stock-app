/** "21 Dec 2026, 03:41:04 pm": the full timestamp shown on an order's confirmation. */
export const formatOrderTime = (at: number) =>
  new Date(at).toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });

/** "21 Dec, 03:41 pm": compact enough for a table row. */
export const formatOrderTimeShort = (at: number) =>
  new Date(at).toLocaleString("en-IN", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });
