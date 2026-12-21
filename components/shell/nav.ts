import { Bell, Briefcase, ChartCandlestick, Eye, ReceiptText } from "lucide-react";

export const NAV_ITEMS = [
  { href: "/", label: "Markets", icon: ChartCandlestick },
  { href: "/watchlists", label: "Watchlists", icon: Eye },
  { href: "/holdings", label: "Holdings", icon: Briefcase },
  { href: "/orders", label: "Orders", icon: ReceiptText },
  { href: "/alerts", label: "Alerts", icon: Bell },
];
