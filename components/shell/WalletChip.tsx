"use client";

import { Wallet } from "lucide-react";
import { useAccount } from "@/lib/account/useAccount";
import { formatMoney } from "@/lib/market/money";

/** The wallet balance, on every page. */
const WalletChip = () => {
  const account = useAccount();

  return (
    <div className="flex items-center gap-2 rounded-lg border border-line bg-panel px-2.5 py-1 num text-[12px]">
      <Wallet size={13} className="text-mut" aria-hidden />
      <span className="sr-only">Wallet balance</span>
      {account ? (
        <b>{formatMoney(account.balance)}</b>
      ) : (
        <span aria-hidden className="h-3 w-24 animate-pulse rounded bg-line/70" />
      )}
    </div>
  );
};
export default WalletChip;
