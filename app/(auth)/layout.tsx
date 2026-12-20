import React from "react";
import Link from "next/link";
import Image from "next/image";

const Layout = ({ children }: { children: React.ReactNode }) => {
  return (
    <main className="auth-layout">
      <section className="auth-left-section scrollbar-hide-default">
        <Link href="/" className="auth-logo">
          <Image src="/assets/icons/logo.svg" alt="Tickr logo" width={140} height={32} className="h-8 w-auto" />
        </Link>
        <div className="flex-1 pb-6 lg:pb-8">{children}</div>
      </section>
      <section className="auth-right-section">
        <div className="relative z-10 lg:mt-4 lg:mb-16">
          <blockquote className="auth-blockquote">
            Tickr turned my watchlist into a winning list. TRhe alerts are spot-on, and I feel more confident making
            moves in the market
          </blockquote>
          <div className="flex items-center justify-between">
            <cite className="auth-testimonial-author">- Rahul Oberoi.</cite>
            <p className="text-gray-500 max-md:text-xs">Retail Investor</p>
            <div className="flex items-center gap-0.5">
              {[...Array.from({ length: 5 })].map((_, index) => (
                <Image
                  src="/assets/icons/star.svg"
                  alt="star"
                  key={`star-${index}`}
                  width={20}
                  height={20}
                  className="h-5 w-5"
                />
              ))}
            </div>
          </div>
        </div>

        <div className="relative flex-1">
          <Image
            src="/assets/images/dashboard.png"
            alt="Dashboard Preview"
            width={1440}
            height={1550}
            className="auth-dashboard-preview absolute top-0"
          />
        </div>
      </section>
    </main>
  );
};
export default Layout;