"use client";

import { HabitGrid } from "@/components/habit-grid";
import { StreakCounter } from "@/components/streak-counter";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Trophy,
  Flame,
  Target,
  Coins,
  TrendingUp,
  Camera,
  Crown,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/lib/auth-context";
import { useHabitGrid, useUserStats } from "@/hooks/use-stats";
import { useGlobalLeaderboard } from "@/hooks/use-leaderboard";

export default function StatsPage() {
  const { user } = useAuth();
  const { days, loading: gridLoading } = useHabitGrid(91);
  const { stats, loading: statsLoading } = useUserStats();
  const { entries, myRank, loading: lbLoading } = useGlobalLeaderboard(50);

  const statCards = [
    {
      icon: Flame,
      label: "Current Streak",
      value: `${stats.currentStreak}d`,
      accent: "text-brand-fire",
    },
    {
      icon: Target,
      label: "Completion",
      value: `${stats.completionRate}%`,
      accent: "text-success",
    },
    {
      icon: Coins,
      label: "SOL Earned",
      value: stats.totalSolEarned.toFixed(2),
      accent: "text-brand-gold",
    },
    {
      icon: Trophy,
      label: "Pools Won",
      value: `${stats.totalPoolsWon}/${stats.totalPoolsJoined}`,
      accent: "text-info",
    },
    {
      icon: TrendingUp,
      label: "Win Rate",
      value: `${stats.winRate}%`,
      accent: "text-success",
    },
    {
      icon: Camera,
      label: "Proofs",
      value: stats.totalProofsSubmitted,
      accent: "text-subtle",
    },
  ];

  return (
    <div className="min-h-screen bg-background">
      <div className="sticky top-0 z-10 bg-background/95 backdrop-blur-sm border-b border-white/6 px-4 py-4">
        <h1 className="text-2xl font-700 text-foreground">Stats</h1>
      </div>

      <div className="px-4 py-6 space-y-8">
        <Tabs defaultValue="overview" className="w-full">
          <TabsList className="w-full bg-elevated border border-white/6">
            <TabsTrigger
              value="overview"
              className="flex-1 data-[state=active]:bg-brand-fire/20 data-[state=active]:text-brand-fire"
            >
              Overview
            </TabsTrigger>
            <TabsTrigger
              value="leaderboard"
              className="flex-1 data-[state=active]:bg-brand-fire/20 data-[state=active]:text-brand-fire"
            >
              Leaderboard
            </TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-8 mt-6">
            {/* Streak hero */}
            <div className="flex items-center justify-around bg-surface rounded-2xl border border-white/6 p-6">
              <div className="text-center">
                <StreakCounter days={stats.currentStreak} size="xl" />
                <p className="text-xs text-faint mt-2">current</p>
              </div>
              <div className="w-px h-16 bg-white/6" />
              <div className="text-center">
                <StreakCounter days={stats.bestStreak} size="xl" />
                <p className="text-xs text-faint mt-2">best</p>
              </div>
            </div>

            {/* Stat cards */}
            <div className="grid grid-cols-2 gap-3">
              {statCards.map((s) => (
                <div
                  key={s.label}
                  className="bg-surface rounded-2xl border border-white/6 p-4"
                >
                  <div className="flex items-center gap-2 mb-2">
                    <s.icon size={14} className={s.accent} />
                    <span className="text-xs text-faint">{s.label}</span>
                  </div>
                  <p className="text-xl font-700 font-mono text-foreground">
                    {statsLoading ? "…" : s.value}
                  </p>
                </div>
              ))}
            </div>

            {/* Full habit grid */}
            <div className="bg-surface rounded-2xl border border-white/6 p-4 overflow-x-auto">
              <h3 className="font-600 text-foreground text-sm mb-4">
                Last 13 weeks
              </h3>
              {gridLoading ? (
                <div className="h-32 rounded-xl bg-elevated animate-pulse" />
              ) : (
                <HabitGrid days={days} variant="full" />
              )}
            </div>
          </TabsContent>

          <TabsContent value="leaderboard" className="mt-6">
            <Leaderboard
              entries={entries}
              myRank={myRank}
              loading={lbLoading}
              myId={user?.id}
            />
          </TabsContent>
        </Tabs>
      </div>

      <div className="h-20" />
    </div>
  );
}

function Leaderboard({
  entries,
  myRank,
  loading,
  myId,
}: {
  entries: ReturnType<typeof useGlobalLeaderboard>["entries"];
  myRank: ReturnType<typeof useGlobalLeaderboard>["myRank"];
  loading: boolean;
  myId?: string;
}) {
  if (loading) {
    return (
      <div className="space-y-2">
        {[1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="h-14 rounded-xl bg-surface animate-pulse" />
        ))}
      </div>
    );
  }

  if (entries.length === 0) {
    return (
      <div className="text-center py-16">
        <Trophy size={40} className="text-faint mx-auto mb-4" />
        <p className="text-subtle">No rankings yet — be the first</p>
      </div>
    );
  }

  const podium = entries.slice(0, 3);
  const rest = entries.slice(3);

  return (
    <div className="space-y-4">
      {/* Podium */}
      <div className="flex items-end justify-center gap-3 py-4">
        {[podium[1], podium[0], podium[2]].map(
          (e, i) =>
            e && (
              <div
                key={e.user_id}
                className={cn(
                  "flex flex-col items-center",
                  i === 1 ? "order-2 -translate-y-2" : "order-1"
                )}
              >
                {i === 1 && (
                  <Crown size={18} className="text-brand-gold mb-1" />
                )}
                <Avatar
                  className={cn(
                    "border-2",
                    i === 1
                      ? "w-16 h-16 border-brand-gold glow-gold"
                      : "w-12 h-12 border-white/10"
                  )}
                >
                  <AvatarImage src={e.avatar_url || undefined} />
                  <AvatarFallback className="bg-elevated text-subtle">
                    {(e.display_name || "P").charAt(0).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <p className="text-xs text-foreground font-600 mt-2 max-w-20 truncate">
                  {e.display_name || "Player"}
                </p>
                <p className="text-xs font-mono text-brand-fire">
                  {e.current_streak}d
                </p>
              </div>
            )
        )}
      </div>

      {/* My rank banner (if outside top 3) */}
      {myRank && myRank.rank > 3 && (
        <div className="bg-brand-fire/10 border border-brand-fire/30 rounded-xl px-4 py-3 flex items-center gap-3">
          <span className="font-mono font-700 text-brand-fire w-6 text-center">
            {myRank.rank}
          </span>
          <span className="text-sm text-foreground flex-1">You</span>
          <span className="text-xs font-mono text-subtle">
            {myRank.current_streak}d streak
          </span>
        </div>
      )}

      {/* Rest of list */}
      <div className="bg-surface rounded-2xl border border-white/6 divide-y divide-white/6">
        {rest.map((e) => (
          <div
            key={e.user_id}
            className={cn(
              "flex items-center gap-3 px-4 py-3",
              e.user_id === myId && "bg-brand-fire/5"
            )}
          >
            <span className="w-6 text-center font-mono text-sm text-faint">
              {e.rank}
            </span>
            <Avatar className="w-8 h-8">
              <AvatarImage src={e.avatar_url || undefined} />
              <AvatarFallback className="bg-elevated text-xs text-subtle">
                {(e.display_name || "P").charAt(0).toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <div className="flex-1 min-w-0">
              <p className="text-sm text-foreground truncate">
                {e.display_name || "Player"}
                {e.user_id === myId && (
                  <span className="text-brand-fire ml-1">(you)</span>
                )}
              </p>
              <p className="text-xs text-faint">
                {e.total_pools_won} wins •{" "}
                {e.total_sol_earned.toFixed(1)} SOL
              </p>
            </div>
            <div className="flex items-center gap-1">
              <Flame size={14} className="text-brand-fire" />
              <span className="font-mono text-sm text-foreground">
                {e.current_streak}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
