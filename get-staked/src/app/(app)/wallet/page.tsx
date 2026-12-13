"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowDownToLine,
  ArrowUpFromLine,
  Coins,
  Sparkles,
  Trophy,
  ShieldCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { useWallet } from "@/hooks/use-wallet";
import { useAuth } from "@/lib/auth-context";

const TX_META: Record<
  string,
  { label: string; icon: typeof Coins; positive: boolean }
> = {
  stake_deposit: { label: "Staked", icon: ArrowUpFromLine, positive: false },
  stake_refund: { label: "Refund", icon: ArrowDownToLine, positive: true },
  winnings_claim: { label: "Winnings", icon: Trophy, positive: true },
  penalty: { label: "Penalty", icon: ArrowUpFromLine, positive: false },
};

export default function WalletPage() {
  const router = useRouter();
  const { profile } = useAuth();
  const { balance, transactions, loading, airdrop } = useWallet();
  const [airdropping, setAirdropping] = useState(false);

  async function handleAirdrop() {
    setAirdropping(true);
    const result = await airdrop();
    setAirdropping(false);
    if (result.success) {
      toast.success("+5 SOL airdropped");
    } else {
      toast.error(result.error || "Airdrop failed");
    }
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="sticky top-0 z-10 bg-background/95 backdrop-blur-sm border-b border-white/6 px-4 py-3">
        <div className="flex items-center gap-3">
          <button
            onClick={() => router.back()}
            className="w-8 h-8 rounded-full bg-elevated flex items-center justify-center text-subtle hover:text-foreground"
          >
            <ArrowLeft size={16} />
          </button>
          <h1 className="text-lg font-600 text-foreground">Wallet</h1>
        </div>
      </div>

      <div className="px-4 py-6 space-y-6">
        {/* Balance hero */}
        <div className="bg-surface rounded-3xl border border-white/6 p-8 text-center relative overflow-hidden">
          <div className="absolute inset-0 bg-linear-to-br from-brand-fire/10 to-brand-gold/10 pointer-events-none" />
          <p className="text-xs text-faint uppercase tracking-wider mb-2 relative">
            Demo Balance
          </p>
          <p className="text-5xl font-800 font-mono gradient-text-gold relative">
            {balance.toFixed(2)}
          </p>
          <p className="text-sm text-subtle mt-1 relative">SOL</p>

          <div className="grid grid-cols-2 gap-3 mt-6 relative">
            <div className="bg-elevated rounded-xl p-3">
              <p className="text-xs text-faint">Total staked</p>
              <p className="font-mono text-foreground font-600">
                {(profile?.total_sol_staked ?? 0).toFixed(2)}
              </p>
            </div>
            <div className="bg-elevated rounded-xl p-3">
              <p className="text-xs text-faint">Total earned</p>
              <p className="font-mono text-success font-600">
                {(profile?.total_sol_earned ?? 0).toFixed(2)}
              </p>
            </div>
          </div>
        </div>

        {/* Airdrop */}
        <Button
          onClick={handleAirdrop}
          disabled={airdropping}
          className="w-full bg-linear-to-r from-brand-fire to-brand-gold py-6"
        >
          <Sparkles size={18} className="mr-2" />
          {airdropping ? "Airdropping..." : "Claim +5 Demo SOL"}
        </Button>

        <p className="text-xs text-faint text-center -mt-3">
          Demo SOL for testing. Real Phantom wallet staking is on the roadmap.
        </p>

        {/* Transactions */}
        <div>
          <h2 className="text-sm font-600 text-subtle mb-3">
            Recent Transactions
          </h2>
          <div className="bg-surface rounded-2xl border border-white/6 divide-y divide-white/6">
            {loading ? (
              [1, 2, 3].map((i) => (
                <div key={i} className="h-14 animate-pulse" />
              ))
            ) : transactions.length === 0 ? (
              <div className="py-12 text-center">
                <Coins size={32} className="text-faint mx-auto mb-3" />
                <p className="text-sm text-subtle">
                  No transactions yet — join a pool to stake
                </p>
              </div>
            ) : (
              transactions.map((tx) => {
                const meta = TX_META[tx.type] || {
                  label: tx.type,
                  icon: Coins,
                  positive: true,
                };
                return (
                  <div
                    key={tx.id}
                    className="flex items-center gap-3 px-4 py-3"
                  >
                    <div
                      className={cn(
                        "w-9 h-9 rounded-xl flex items-center justify-center",
                        meta.positive ? "bg-success/15" : "bg-danger/15"
                      )}
                    >
                      <meta.icon
                        size={16}
                        className={
                          meta.positive ? "text-success" : "text-danger"
                        }
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-foreground">{meta.label}</p>
                      <p className="text-xs text-faint">
                        {tx.created_at
                          ? new Date(tx.created_at).toLocaleDateString(
                              "en-US",
                              { month: "short", day: "numeric" }
                            )
                          : ""}
                      </p>
                    </div>
                    <div className="text-right">
                      <p
                        className={cn(
                          "font-mono text-sm font-600",
                          meta.positive ? "text-success" : "text-danger"
                        )}
                      >
                        {meta.positive ? "+" : "−"}
                        {tx.amount.toFixed(2)}
                      </p>
                      <Badge
                        className={cn(
                          "text-[10px] border-0",
                          tx.status === "confirmed"
                            ? "bg-success/15 text-success"
                            : "bg-warning/15 text-warning"
                        )}
                      >
                        {tx.status}
                      </Badge>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Trust note */}
        <div className="flex items-start gap-3 bg-surface rounded-2xl border border-white/6 p-4">
          <ShieldCheck size={18} className="text-brand-fire shrink-0 mt-0.5" />
          <p className="text-xs text-subtle">
            Stakes are pooled when you join and returned plus winnings when you
            complete a challenge. Missed proofs put your stake into the pot
            for the winners.
          </p>
        </div>
      </div>
    </div>
  );
}
