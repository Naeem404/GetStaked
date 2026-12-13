"use client";

import { use, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Users,
  Calendar,
  Camera,
  Copy,
  Crown,
  Flame,
  ShieldCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { useAuth } from "@/lib/auth-context";
import { usePoolDetail, joinPool } from "@/hooks/use-pools";
import { usePoolLeaderboard } from "@/hooks/use-leaderboard";
import { usePendingProofs } from "@/hooks/use-proofs";
import { useWallet } from "@/hooks/use-wallet";
import { StreakCounter } from "@/components/streak-counter";

export default function PoolDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const { user, refreshProfile } = useAuth();
  const { pool, loading, refetch } = usePoolDetail(id);
  const { entries: leaderboard } = usePoolLeaderboard(id);
  const { pendingProofs, refetch: refetchPending } = usePendingProofs();
  const { balance, refetch: refetchWallet } = useWallet();
  const [joining, setJoining] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  if (loading) {
    return (
      <div className="min-h-screen bg-background p-4 space-y-4">
        <div className="h-8 w-24 bg-surface rounded animate-pulse" />
        <div className="h-32 rounded-2xl bg-surface animate-pulse" />
        <div className="h-48 rounded-2xl bg-surface animate-pulse" />
      </div>
    );
  }

  if (!pool) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center p-4">
        <p className="text-subtle mb-4">Pool not found</p>
        <Button variant="outline" onClick={() => router.push("/pools")}>
          Back to Pools
        </Button>
      </div>
    );
  }

  const isMember = !!pool.my_membership;
  const pendingHere = pendingProofs.some((p) => p.pool_id === pool.id);
  const members = pool.pool_members.filter(
    (m) => m.status === "active" || m.status === "completed"
  );
  const canAfford = balance >= pool.stake_amount;
  const daysLeft = pool.ends_at
    ? Math.max(
        0,
        Math.ceil(
          (new Date(pool.ends_at).getTime() - Date.now()) / 86400000
        )
      )
    : pool.duration_days;

  async function handleJoin() {
    if (!user || !pool) return;
    setJoining(true);
    try {
      const { error } = await joinPool(pool.id, user.id);
      if (error) throw new Error(error.message);
      toast.success(`Staked ${pool.stake_amount} SOL. Good luck!`);
      setConfirmOpen(false);
      await Promise.all([refetch(), refetchWallet(), refetchPending(), refreshProfile()]);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to join");
    } finally {
      setJoining(false);
    }
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="sticky top-0 z-10 bg-background/95 backdrop-blur-sm border-b border-white/6 px-4 py-3">
        <div className="flex items-center gap-3">
          <button
            onClick={() => router.back()}
            className="w-8 h-8 rounded-full bg-elevated flex items-center justify-center text-subtle hover:text-foreground"
          >
            <ArrowLeft size={16} />
          </button>
          <h1 className="text-lg font-600 text-foreground truncate">
            {pool.name}
          </h1>
        </div>
      </div>

      <div className="px-4 py-6 space-y-6">
        {/* Hero */}
        <div className="text-center">
          <div className="text-6xl mb-3">{pool.emoji || "🎯"}</div>
          <h2 className="text-2xl font-700 text-foreground">{pool.name}</h2>
          {pool.description && (
            <p className="text-sm text-subtle mt-2 max-w-xs mx-auto">
              {pool.description}
            </p>
          )}

          <div className="flex items-center justify-center gap-2 mt-3">
            <Badge
              className={cn(
                "border-0 text-xs",
                pool.status === "active"
                  ? "bg-success/15 text-success"
                  : pool.status === "waiting"
                  ? "bg-warning/15 text-warning"
                  : "bg-elevated text-subtle"
              )}
            >
              {pool.status}
            </Badge>
            {pool.category && (
              <Badge className="bg-elevated text-subtle border-0 text-xs capitalize">
                {pool.category}
              </Badge>
            )}
            {pool.is_hot && (
              <Badge className="bg-brand-fire/15 text-brand-fire border-0 text-xs">
                <Flame size={10} className="mr-1" /> Hot
              </Badge>
            )}
          </div>
        </div>

        {/* Stats grid */}
        <div className="grid grid-cols-2 gap-3">
          <div className="bg-surface rounded-2xl border border-white/6 p-4 text-center">
            <p className="text-2xl font-700 font-mono text-brand-gold">
              {(pool.pot_size ?? 0).toFixed(2)}
            </p>
            <p className="text-xs text-faint mt-1">SOL in the pot</p>
          </div>
          <div className="bg-surface rounded-2xl border border-white/6 p-4 text-center">
            <p className="text-2xl font-700 font-mono text-foreground">
              {pool.stake_amount}
            </p>
            <p className="text-xs text-faint mt-1">SOL to enter</p>
          </div>
          <div className="bg-surface rounded-2xl border border-white/6 p-4 text-center">
            <p className="text-2xl font-700 font-mono text-foreground flex items-center justify-center gap-1">
              <Users size={16} className="text-faint" />
              {pool.current_players ?? 0}
              <span className="text-faint text-sm">/{pool.max_players}</span>
            </p>
            <p className="text-xs text-faint mt-1">Players</p>
          </div>
          <div className="bg-surface rounded-2xl border border-white/6 p-4 text-center">
            <p className="text-2xl font-700 font-mono text-foreground flex items-center justify-center gap-1">
              <Calendar size={16} className="text-faint" />
              {daysLeft}
            </p>
            <p className="text-xs text-faint mt-1">Days left</p>
          </div>
        </div>

        {/* Proof requirements */}
        <div className="bg-surface rounded-2xl border border-white/6 p-4">
          <div className="flex items-center gap-2 mb-2">
            <ShieldCheck size={16} className="text-brand-fire" />
            <h3 className="font-600 text-foreground text-sm">
              Daily proof required
            </h3>
          </div>
          <p className="text-sm text-subtle">{pool.proof_description}</p>
        </div>

        {/* Invite code */}
        {pool.is_private && pool.invite_code && isMember && (
          <div className="bg-surface rounded-2xl border border-white/6 p-4 flex items-center justify-between">
            <div>
              <p className="text-xs text-faint">Invite code</p>
              <p className="font-mono text-lg text-brand-gold">
                {pool.invite_code}
              </p>
            </div>
            <Button
              size="sm"
              variant="outline"
              className="border-white/10"
              onClick={() => {
                navigator.clipboard?.writeText(pool.invite_code!);
                toast.success("Invite code copied");
              }}
            >
              <Copy size={14} />
            </Button>
          </div>
        )}

        {/* Leaderboard */}
        <div>
          <h3 className="font-600 text-foreground mb-3 flex items-center gap-2">
            <Crown size={16} className="text-brand-gold" /> Leaderboard
          </h3>
          <div className="bg-surface rounded-2xl border border-white/6 divide-y divide-white/6">
            {leaderboard.length === 0 ? (
              members.map((m, i) => (
                <MemberRow
                  key={m.id}
                  rank={i + 1}
                  name={m.profiles?.display_name || "Player"}
                  avatar={m.profiles?.avatar_url}
                  streak={m.current_streak ?? 0}
                  isYou={m.user_id === user?.id}
                />
              ))
            ) : (
              leaderboard.map((e) => (
                <MemberRow
                  key={e.user_id}
                  rank={e.rank}
                  name={e.display_name || "Player"}
                  avatar={e.avatar_url}
                  streak={e.current_streak}
                  isYou={e.user_id === user?.id}
                />
              ))
            )}
            {members.length === 0 && leaderboard.length === 0 && (
              <p className="text-sm text-faint text-center py-6">
                No players yet — be the first
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Bottom CTA */}
      <div className="fixed bottom-16 left-0 right-0 px-4 pb-4 bg-linear-to-t from-background via-background to-transparent pt-8">
        {isMember ? (
          pendingHere ? (
            <Button
              className="w-full bg-linear-to-r from-brand-fire to-brand-gold py-6 text-base glow-fire"
              asChild
            >
              <Link href={`/prove?pool=${pool.id}`}>
                <Camera size={18} className="mr-2" /> Submit Today&apos;s Proof
              </Link>
            </Button>
          ) : (
            <div className="bg-surface rounded-2xl border border-success/30 p-4 text-center">
              <p className="text-success text-sm font-600">
                ✓ Proof submitted for today
              </p>
              <p className="text-xs text-faint mt-1">
                Come back tomorrow to keep the streak
              </p>
            </div>
          )
        ) : (
          <Button
            className="w-full bg-linear-to-r from-brand-fire to-brand-gold py-6 text-base glow-fire"
            onClick={() => setConfirmOpen(true)}
            disabled={(pool.current_players ?? 0) >= pool.max_players}
          >
            {(pool.current_players ?? 0) >= pool.max_players
              ? "Pool Full"
              : `Join & Stake ${pool.stake_amount} SOL`}
          </Button>
        )}
      </div>

      {/* Join confirmation */}
      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent className="bg-surface border-white/10 max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-foreground">Confirm Stake</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <p className="text-sm text-subtle">
              You&apos;re about to stake{" "}
              <span className="font-mono text-brand-gold font-600">
                {pool.stake_amount} SOL
              </span>{" "}
              on <span className="text-foreground">{pool.name}</span> for{" "}
              {pool.duration_days} days. Miss a daily proof and you could lose
              your stake.
            </p>
            <div className="bg-elevated rounded-xl p-3 flex justify-between text-sm">
              <span className="text-subtle">Your balance</span>
              <span
                className={cn(
                  "font-mono",
                  canAfford ? "text-brand-gold" : "text-danger"
                )}
              >
                {balance.toFixed(2)} SOL
              </span>
            </div>
            {!canAfford && (
              <p className="text-xs text-danger">
                Insufficient balance.{" "}
                <Link href="/wallet" className="underline">
                  Get more SOL
                </Link>
              </p>
            )}
            <Button
              onClick={handleJoin}
              disabled={joining || !canAfford}
              className="w-full bg-linear-to-r from-brand-fire to-brand-gold py-5"
            >
              {joining ? "Staking..." : `Stake ${pool.stake_amount} SOL`}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <div className="h-36" />
    </div>
  );
}

function MemberRow({
  rank,
  name,
  avatar,
  streak,
  isYou,
}: {
  rank: number;
  name: string;
  avatar: string | null | undefined;
  streak: number;
  isYou: boolean;
}) {
  return (
    <div
      className={cn(
        "flex items-center gap-3 px-4 py-3",
        isYou && "bg-brand-fire/5"
      )}
    >
      <span
        className={cn(
          "w-6 text-center font-mono text-sm",
          rank <= 3 ? "text-brand-gold font-700" : "text-faint"
        )}
      >
        {rank}
      </span>
      <Avatar className="w-8 h-8">
        <AvatarImage src={avatar || undefined} />
        <AvatarFallback className="bg-elevated text-xs text-subtle">
          {name.charAt(0).toUpperCase()}
        </AvatarFallback>
      </Avatar>
      <span className="flex-1 text-sm text-foreground truncate">
        {name}
        {isYou && <span className="text-brand-fire ml-1">(you)</span>}
      </span>
      <StreakCounter days={streak} size="sm" />
    </div>
  );
}
