"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  ArrowRight,
  ShieldCheck,
  Camera,
  Trophy,
  Flame,
  Users,
  Zap,
  TrendingUp,
} from "lucide-react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/lib/auth-context";

export default function LandingPage() {
  const { user } = useAuth();
  const [liveStats, setLiveStats] = useState<{
    activePools: number;
    solStaked: number;
    players: number;
  } | null>(null);

  useEffect(() => {
    async function fetchLiveStats() {
      // Public stats RPC (see supabase-migration-web.sql). Falls back to
      // a direct query for authenticated sessions, else hides the strip.
      try {
        const { data, error } = await supabase.rpc(
          "get_platform_stats" as never
        );
        const stats = Array.isArray(data) ? data[0] : data;
        if (!error && stats) {
          const s = stats as {
            active_pools: number;
            sol_staked: number;
            players: number;
          };
          if (s.active_pools > 0) {
            setLiveStats({
              activePools: s.active_pools,
              solStaked: s.sol_staked,
              players: s.players,
            });
            return;
          }
        }
      } catch {
        // fall through
      }

      const { data: pools } = await supabase
        .from("pools")
        .select("pot_size, current_players")
        .in("status", ["waiting", "active"])
        .eq("is_private", false);

      if (pools && pools.length > 0) {
        setLiveStats({
          activePools: pools.length,
          solStaked: pools.reduce((s, p) => s + (p.pot_size ?? 0), 0),
          players: pools.reduce((s, p) => s + (p.current_players ?? 0), 0),
        });
      }
    }
    fetchLiveStats();
  }, []);

  const ctaHref = user ? "/dashboard" : "/auth";
  const ctaLabel = user ? "Open App" : "Get Started";

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Nav */}
      <nav className="flex items-center justify-between px-4 py-4 max-w-2xl mx-auto">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-linear-to-br from-brand-fire to-brand-gold">
            <Flame className="h-5 w-5 text-white" />
          </div>
          <span className="font-700 tracking-tight gradient-text-fire">
            GET STAKED
          </span>
        </div>
        <Button
          size="sm"
          variant="outline"
          className="border-white/10 bg-elevated"
          asChild
        >
          <Link href={ctaHref}>{user ? "Dashboard" : "Sign In"}</Link>
        </Button>
      </nav>

      {/* Hero */}
      <section className="px-4 pt-12 pb-16 text-center relative">
        <div className="pointer-events-none absolute inset-0">
          <div className="absolute left-1/2 top-0 h-[400px] w-[400px] -translate-x-1/2 rounded-full bg-brand-fire/8 blur-[120px]" />
        </div>
        <div className="max-w-md mx-auto relative">
          <div className="inline-flex items-center gap-2 rounded-full border border-brand-fire/30 bg-brand-fire/10 px-3 py-1 text-xs text-brand-fire mb-6">
            <Zap size={12} />
            Money-backed accountability
          </div>
          <h1 className="text-5xl font-800 mb-4 gradient-text-fire leading-tight">
            GET STAKED
          </h1>
          <p className="text-xl text-subtle mb-3">
            Stake SOL on your habits. Win or lose. No excuses.
          </p>
          <p className="text-sm text-faint mb-8">
            Join competitive pools, submit daily photo proof verified by AI,
            and split the pot when you outlast everyone else.
          </p>
          <Button
            size="lg"
            className="w-full bg-linear-to-r from-brand-fire to-brand-gold text-lg py-6 glow-fire"
            asChild
          >
            <Link href={ctaHref}>
              {ctaLabel}
              <ArrowRight className="ml-2" size={20} />
            </Link>
          </Button>

          {/* Live stats strip */}
          {liveStats && (
            <div className="mt-10 grid grid-cols-3 gap-3">
              <div className="rounded-xl border border-white/6 bg-surface p-3">
                <p className="text-xl font-700 font-mono text-brand-gold">
                  {liveStats.solStaked.toFixed(1)}
                </p>
                <p className="text-xs text-faint">SOL staked</p>
              </div>
              <div className="rounded-xl border border-white/6 bg-surface p-3">
                <p className="text-xl font-700 font-mono text-foreground">
                  {liveStats.activePools}
                </p>
                <p className="text-xs text-faint">Live pools</p>
              </div>
              <div className="rounded-xl border border-white/6 bg-surface p-3">
                <p className="text-xl font-700 font-mono text-foreground">
                  {liveStats.players}
                </p>
                <p className="text-xs text-faint">Players</p>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* How It Works */}
      <section className="px-4 py-16">
        <div className="max-w-md mx-auto">
          <h2 className="text-2xl font-700 text-center mb-12 text-foreground">
            How It Works
          </h2>

          <div className="space-y-8">
            <div className="flex flex-col items-center text-center">
              <div className="w-16 h-16 bg-linear-to-br from-brand-fire to-brand-gold rounded-2xl flex items-center justify-center mb-4 glow-fire">
                <ShieldCheck size={28} className="text-white" />
              </div>
              <h3 className="text-lg font-600 text-foreground mb-2">STAKE</h3>
              <p className="text-sm text-subtle">
                Join a pool & put SOL on your habit. Real money, real commitment.
              </p>
            </div>

            <div className="flex justify-center">
              <div className="w-px h-8 bg-border" />
            </div>

            <div className="flex flex-col items-center text-center">
              <div className="w-16 h-16 bg-linear-to-br from-brand-fire to-brand-gold rounded-2xl flex items-center justify-center mb-4 glow-fire">
                <Camera size={28} className="text-white" />
              </div>
              <h3 className="text-lg font-600 text-foreground mb-2">PROVE</h3>
              <p className="text-sm text-subtle">
                Daily photo proof. Gemini AI verifies you actually did it.
              </p>
            </div>

            <div className="flex justify-center">
              <div className="w-px h-8 bg-border" />
            </div>

            <div className="flex flex-col items-center text-center">
              <div className="w-16 h-16 bg-linear-to-br from-brand-fire to-brand-gold rounded-2xl flex items-center justify-center mb-4 glow-fire">
                <Trophy size={28} className="text-white" />
              </div>
              <h3 className="text-lg font-600 text-foreground mb-2">WIN</h3>
              <p className="text-sm text-subtle">
                Outlast the dropouts. Winners split the entire pot.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Feature highlights */}
      <section className="px-4 py-16 border-t border-white/6">
        <div className="max-w-md mx-auto space-y-4">
          <h2 className="text-2xl font-700 text-center mb-8 text-foreground">
            Built to make habits stick
          </h2>

          {[
            {
              icon: Flame,
              title: "Snap-style streaks",
              desc: "Fire streaks and GitHub-style habit grids keep you hooked on consistency.",
            },
            {
              icon: Users,
              title: "Competitive pools",
              desc: "Bet against friends or strangers. Every dropout grows your potential payout.",
            },
            {
              icon: TrendingUp,
              title: "AI coaching",
              desc: "A voice coach in your pocket that knows when you're about to slip.",
            },
          ].map((f) => (
            <div
              key={f.title}
              className="flex gap-4 rounded-2xl border border-white/6 bg-surface p-4"
            >
              <div className="w-10 h-10 shrink-0 rounded-xl bg-brand-fire/15 flex items-center justify-center">
                <f.icon size={20} className="text-brand-fire" />
              </div>
              <div>
                <h3 className="font-600 text-foreground">{f.title}</h3>
                <p className="text-sm text-subtle mt-1">{f.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="px-4 py-16 border-t border-white/6">
        <div className="max-w-md mx-auto text-center">
          <h2 className="text-2xl font-700 mb-4 text-foreground">
            Ready to put your money where your habits are?
          </h2>
          <Button
            size="lg"
            className="w-full bg-linear-to-r from-brand-fire to-brand-gold text-lg py-6 glow-fire"
            asChild
          >
            <Link href={ctaHref}>
              {ctaLabel}
              <ArrowRight className="ml-2" size={20} />
            </Link>
          </Button>
        </div>
      </section>

      <footer className="px-4 py-8 text-center border-t border-white/6">
        <p className="text-xs text-faint">
          Built on Solana • AI-verified • Trustless escrow
        </p>
      </footer>
    </div>
  );
}
