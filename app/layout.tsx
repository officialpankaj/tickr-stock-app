import type { Metadata } from "next";
import { Barlow_Semi_Condensed, Inter, JetBrains_Mono } from "next/font/google";
import AlertWatcher from "@/components/alerts/AlertWatcher";
import FeedRunner from "@/components/market/FeedRunner";
import TicketHost from "@/components/ticket/TicketHost";
import Rail from "@/components/shell/Rail";
import TopBar from "@/components/shell/TopBar";
import ToastHost from "@/components/ui/ToastHost";
import "./globals.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });
const jetbrains = JetBrains_Mono({ variable: "--font-jetbrains", subsets: ["latin"] });
const barlow = Barlow_Semi_Condensed({ variable: "--font-barlow", subsets: ["latin"], weight: ["600", "700"] });

export const metadata: Metadata = {
  title: { default: "Tickr", template: "%s · Tickr" },
  description: "Live prices, watchlists, orders, holdings and price alerts for 10 NSE stocks.",
};

// Runs before first paint so a saved light theme doesn't flash dark.
const themeScript = `(function(){try{var t=localStorage.getItem("theme");if(t)document.documentElement.setAttribute("data-theme",t)}catch(e){}})()`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      data-theme="dark"
      suppressHydrationWarning
      className={`${inter.variable} ${jetbrains.variable} ${barlow.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="grid min-h-screen grid-cols-[56px_minmax(0,1fr)] max-md:grid-cols-1 max-md:content-start">
        <FeedRunner />
        <AlertWatcher />
        <Rail />
        <div className="min-w-0">
          <TopBar />
          <main className="px-5 pb-6 max-md:px-3">{children}</main>
          <TicketHost />
          <ToastHost />
        </div>
      </body>
    </html>
  );
}
