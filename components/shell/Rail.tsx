import { Suspense } from "react";
import Link from "next/link";
import NavLinks, { NavList } from "@/components/shell/NavLinks";
import ThemeSwitch from "@/components/shell/ThemeSwitch";

const Rail = () => (
  <nav
    aria-label="Main"
    className="sticky top-0 z-20 flex h-screen flex-col items-center gap-3.5 border-r border-line bg-panel py-3.5 max-md:h-auto max-md:flex-row max-md:border-r-0 max-md:border-b max-md:px-3 max-md:py-2"
  >
    <Link href="/" aria-label="Tickr home" className="grid gap-[3px]">
      <i className="block h-1 w-5 rounded-sm bg-up" />
      <i className="block h-1 w-3.5 rounded-sm bg-tx" />
      <i className="block h-1 w-5 rounded-sm bg-dn" />
    </Link>

    <Suspense fallback={<NavList pathname={null} />}>
      <NavLinks />
    </Suspense>

    <span className="flex-1" />
    <ThemeSwitch />
  </nav>
);
export default Rail;
