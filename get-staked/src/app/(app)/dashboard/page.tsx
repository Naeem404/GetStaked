"use client";

import { StreakCounter } from "@/components/streak-counter";
import { HabitGrid } from "@/components/habit-grid";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Trophy, Users, Clock } from "lucide-react";
import Link from "next/link";
import { useAuth } from "@/lib/auth-context";
import { useMyPools } from "@/hooks/use-pools";
import { useHabitGrid, useUserStats } from "@/hooks/use-stats";
import { usePendingProofs } from "@/hooks/use-proofs";
import { useWallet } from "@/hooks/use-wallet";
import { cn } from "@/lib/utils";

export default function Dashboard() {
  const { profile } = useAuth();
  const { pools: myPools, loading: poolsLoading } = useMyPools();
  const { days: gridDays, loading: gridLoading } = useHabitGrid(28);
  const { stats, loading: statsLoading } = useUserStats();
  const { pendingProofs } = usePendingProofs();
  const { balance } = useWallet();

  const pendingPoolIds = new Set(pendingProofs.map((p) => p.pool_id));

  const firstName =
    profile?.display_name?.split(" ")[0] ||
    profile?.username ||
    "Staker";

  return (
    <div className="min-h-screen bg-background">
      {/* Sticky top bar */}
      <div className="sticky top-0 z-10 bg-background/95 backdrop-blur-sm border-b border-white/6">
        <div className="flex items-center justify-between px-4 py-3">
          <h1 className="text-lg gradient-text-fire font-700">GET STAKED</h1>
          <div className="flex items-center gap-2">
            <Link
              href="/friends"
              className="w-8 h-8 rounded-full bg-elevated border border-white/6 flex items-center justify-center text-subtle hover:text-foreground transition-colors"
            >
              <Users size={15} />
            </Link>
            <Link
              href="/wallet"
              className="flex items-center gap-2 bg-elevated px-3 py-1.5 rounded-full border border-white/6 hover:bg-hover transition-colors"
            >
              <div className="w-5 h-5 bg-linear-to-br from-brand-fire to-brand-gold rounded-full" />
              <span className="text-sm font-mono text-brand-gold">
                {balance.toFixed(2)} SOL
              </span>
            </Link>
            <Link
              href="/settings"
              className="w-8 h-8 rounded-full bg-linear-to-br from-brand-fire/40 to-brand-gold/40 border border-white/10 flex items-center justify-center text-xs font-600 text-white"
            >
              {firstName.charAt(0).toUpperCase()}
            </Link>
          </div>
        </div>
      </div>

      <div className="px-4 py-6 space-y-8">
        {/* Greeting */}
        <div>
          <p className="text-sm text-faint">Welcome back,</p>
          <h2 className="text-xl font-700 text-foreground">{firstName}</h2>
        </div>

        {/* SECTION 1: Streak Hero */}
        <div className="flex flex-col items-center justify-center py-8">
          {statsLoading ? (
            <div className="h-24 w-24 rounded-full bg-elevated animate-pulse" />
          ) : (
            <>
              <StreakCounter days={stats.currentStreak} size="xl" />
              <p className="text-sm text-subtle mt-2">day streak</p>
              <p className="text-xs text-faint mt-1">
                Best: {stats.bestStreak} days
              </p>
            </>
          )}
        </div>

        {/* Pending proofs banner */}
        {pendingProofs.length > 0 && (
          <Link
            href="/prove"
            className="flex items-center gap-3 rounded-2xl border border-brand-amber/40 bg-brand-amber/10 p-4 hover:bg-brand-amber/15 transition-colors"
          >
            <div className="w-10 h-10 rounded-xl bg-brand-amber/20 flex items-center justify-center">
              <Clock size={20} className="text-brand-amber" />
            </div>
            <div className="flex-1">
              <p className="font-600 text-foreground">
                {pendingProofs.length} proof
                {pendingProofs.length > 1 ? "s" : ""} due today
              </p>
              <p className="text-xs text-subtle">
                {pendingProofs[0].deadline} — don&apos;t lose your stake
              </p>
            </div>
            <span className="text-brand-amber text-lg">→</span>
          </Link>
        )}

        {/* SECTION 2: Mini Habit Grid */}
        <div className="flex flex-col items-center gap-4">
          {gridLoading ? (
            <div className="h-28 w-full max-w-xs rounded-xl bg-elevated animate-pulse" />
          ) : (
            <HabitGrid days={gridDays} variant="compact" />
          )}
          <Link
            href="/stats"
            className="text-xs text-brand-fire hover:underline"
          >
            View full history →
          </Link>
        </div>

        {/* SECTION 3: Active Pools */}
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-600 text-foreground">Active</h2>
            <Badge
              variant="secondary"
              className="bg-brand-fire/20 text-brand-fire border-0"
            >
              {myPools.length}
            </Badge>
          </div>

          {poolsLoading ? (
            <div className="space-y-3">
              {[1, 2].map((i) => (
                <div
                  key={i}
                  className="h-24 rounded-2xl bg-surface animate-pulse"
                />
              ))}
            </div>
          ) : myPools.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <div className="w-20 h-20 bg-elevated rounded-2xl flex items-center justify-center mb-4">
                <Trophy size={32} className="text-faint" />
              </div>
              <h3 className="text-lg text-foreground mb-2">No active stakes</h3>
              <p className="text-sm text-subtle mb-4">
                Put your SOL where your mouth is
              </p>
              <Button
                asChild
                className="bg-linear-to-r from-brand-fire to-brand-gold"
              >
                <Link href="/pools">Browse Pools</Link>
              </Button>
            </div>
          ) : (
            <div className="space-y-3">
              {myPools.map((pool) => {
                const streak = pool.my_membership?.current_streak ?? 0;
                const needsProof = pendingPoolIds.has(pool.id);
                const daysDone = pool.my_membership?.days_completed ?? 0;

                return (
                  <Link
                    key={pool.id}
                    href={`/pools/${pool.id}`}
                    className={cn(
                      "block bg-surface rounded-2xl p-4 border border-white/6 transition-all duration-200",
                      "hover:bg-elevated hover:scale-[1.02] active:scale-[0.98]",
                      needsProof && "border-l-4 border-l-brand-amber relative"
                    )}
                  >
                    {needsProof && (
                      <div className="absolute top-4 right-4 w-2 h-2 bg-brand-amber rounded-full animate-pulse" />
                    )}

                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <span className="text-2xl">
                          {pool.emoji || "🎯"}
                        </span>
                        <div>
                          <p className="font-medium text-foreground">
                            {pool.name}
                          </p>
                          <div className="flex items-center gap-2 mt-1">
                            <span className="text-xs text-faint">
                              {pool.stake_amount} SOL staked
                            </span>
                            <span className="text-xs text-faint">•</span>
                            <span className="text-xs text-faint">
                              {pool.current_players}/{pool.max_players} players
                            </span>
                          </div>
                        </div>
                      </div>

                      <StreakCounter days={streak} size="sm" />
                    </div>

                    <div className="mt-3">
                      <ProgressDots
                        current={daysDone}
                        total={pool.duration_days}
                      />
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <div className="h-20" />
    </div>
  );
}

function ProgressDots({
  current,
  total,
}: {
  current: number;
  total: number;
}) {
  const shown = Math.min(total, 30);
  const filled = Math.round((current / Math.max(total, 1)) * shown);
  return (
    <div className="flex gap-1 flex-wrap">
      {Array.from({ length: shown }, (_, i) => (
        <div
          key={i}
          className={cn(
            "w-2 h-2 rounded-full transition-all duration-200",
            i < filled ? "bg-brand-fire" : "bg-muted/40"
          )}
        />
      ))}
    </div>
  );
}
