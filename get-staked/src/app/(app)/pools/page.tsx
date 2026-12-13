"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Search,
  Plus,
  Users,
  Flame,
  Lock,
  ChevronRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { useAuth } from "@/lib/auth-context";
import { usePools, useMyPools, createPool } from "@/hooks/use-pools";
import { stakeDemo } from "@/lib/wallet";
import type { Database } from "@/lib/database.types";

type PoolCategory = Database["public"]["Enums"]["pool_category"];

const CATEGORIES: { id: PoolCategory | "all"; label: string }[] = [
  { id: "all", label: "All" },
  { id: "fitness", label: "Fitness" },
  { id: "health", label: "Health" },
  { id: "education", label: "Education" },
  { id: "wellness", label: "Wellness" },
  { id: "productivity", label: "Productivity" },
  { id: "creative", label: "Creative" },
];

const EMOJI_OPTIONS = [
  "🏃", "💪", "📚", "🧘", "💻", "🎨", "🥗", "😴",
  "✍️", "🎸", "🚰", "🚭", "🏊", "🚴", "📝", "🧠",
];

export default function PoolsPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [category, setCategory] = useState<PoolCategory | "all">("all");
  const [search, setSearch] = useState("");
  const [createOpen, setCreateOpen] = useState(false);

  const { pools, loading, refetch } = usePools(
    category === "all" ? undefined : category
  );
  const { pools: myPools } = useMyPools();
  const myPoolIds = new Set(myPools.map((p) => p.id));

  const filtered = pools.filter(
    (p) =>
      !p.is_private &&
      (p.name.toLowerCase().includes(search.toLowerCase()) ||
        p.description?.toLowerCase().includes(search.toLowerCase()))
  );

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="sticky top-0 z-10 bg-background/95 backdrop-blur-sm border-b border-white/6 px-4 py-4">
        <div className="flex items-center justify-between mb-4">
          <h1 className="text-2xl font-700 text-foreground">Pools</h1>
          <CreatePoolDialog
            open={createOpen}
            onOpenChange={setCreateOpen}
            onCreated={(id) => {
              setCreateOpen(false);
              refetch();
              router.push(`/pools/${id}`);
            }}
          />
        </div>

        {/* Search */}
        <div className="relative">
          <Search
            size={16}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-faint"
          />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search pools..."
            className="w-full rounded-xl border border-white/8 bg-elevated pl-9 pr-3 py-2.5 text-sm text-foreground placeholder:text-faint focus:border-brand-fire focus:outline-none"
          />
        </div>

        {/* Category chips */}
        <div className="flex gap-2 mt-3 overflow-x-auto pb-1 -mx-4 px-4 scrollbar-none">
          {CATEGORIES.map((c) => (
            <button
              key={c.id}
              onClick={() => setCategory(c.id)}
              className={cn(
                "shrink-0 rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors border",
                category === c.id
                  ? "bg-brand-fire/20 text-brand-fire border-brand-fire/40"
                  : "bg-elevated text-subtle border-white/6 hover:text-foreground"
              )}
            >
              {c.label}
            </button>
          ))}
        </div>
      </div>

      {/* Pool list */}
      <div className="px-4 py-4 space-y-3">
        {loading ? (
          [1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-28 rounded-2xl bg-surface animate-pulse"
            />
          ))
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center py-16 text-center">
            <div className="w-16 h-16 bg-elevated rounded-2xl flex items-center justify-center mb-4">
              <Flame size={28} className="text-faint" />
            </div>
            <p className="text-foreground font-600 mb-1">No pools found</p>
            <p className="text-sm text-subtle">
              Try another category or create your own
            </p>
          </div>
        ) : (
          filtered.map((pool) => (
            <PoolCard
              key={pool.id}
              pool={pool}
              joined={myPoolIds.has(pool.id)}
              isMine={pool.creator_id === user?.id}
            />
          ))
        )}
      </div>

      <div className="h-20" />
    </div>
  );
}

function PoolCard({
  pool,
  joined,
  isMine,
}: {
  pool: {
    id: string;
    name: string;
    emoji: string | null;
    description: string | null;
    stake_amount: number;
    duration_days: number;
    current_players: number | null;
    max_players: number;
    pot_size: number | null;
    status: string | null;
    is_private: boolean | null;
    is_hot: boolean | null;
    creator_id: string;
  };
  joined: boolean;
  isMine: boolean;
}) {
  const spotsLeft = pool.max_players - (pool.current_players ?? 0);
  const full = spotsLeft <= 0;

  return (
    <Link
      href={`/pools/${pool.id}`}
      className="block bg-surface rounded-2xl p-4 border border-white/6 hover:bg-elevated transition-all duration-200 active:scale-[0.98]"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <span className="text-3xl">{pool.emoji || "🎯"}</span>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <p className="font-600 text-foreground truncate">{pool.name}</p>
              {pool.is_private && (
                <Lock size={12} className="text-faint shrink-0" />
              )}
            </div>
            {pool.description && (
              <p className="text-xs text-subtle mt-0.5 line-clamp-1">
                {pool.description}
              </p>
            )}
            <div className="flex items-center gap-2 mt-1.5 text-xs text-faint">
              <span className="flex items-center gap-1">
                <Users size={11} />
                {pool.current_players ?? 0}/{pool.max_players}
              </span>
              <span>•</span>
              <span>{pool.duration_days}d</span>
            </div>
          </div>
        </div>

        <div className="flex flex-col items-end gap-1.5 shrink-0">
          <span className="font-mono text-sm text-brand-gold font-600">
            {pool.stake_amount} SOL
          </span>
          <span className="text-xs text-faint">
            pot {(pool.pot_size ?? 0).toFixed(1)}
          </span>
        </div>
      </div>

      <div className="flex items-center justify-between mt-3 pt-3 border-t border-white/6">
        <div className="flex items-center gap-2">
          {joined && (
            <Badge className="bg-success/15 text-success border-0 text-xs">
              Joined
            </Badge>
          )}
          {isMine && (
            <Badge className="bg-info/15 text-info border-0 text-xs">
              Yours
            </Badge>
          )}
          {pool.is_hot && (
            <Badge className="bg-brand-fire/15 text-brand-fire border-0 text-xs">
              <Flame size={10} className="mr-1" /> Hot
            </Badge>
          )}
          {pool.status === "waiting" && !full && (
            <Badge className="bg-elevated text-subtle border-white/6 text-xs">
              {spotsLeft} spot{spotsLeft !== 1 ? "s" : ""} left
            </Badge>
          )}
          {full && !joined && (
            <Badge className="bg-danger/15 text-danger border-0 text-xs">
              Full
            </Badge>
          )}
        </div>
        <ChevronRight size={16} className="text-faint" />
      </div>
    </Link>
  );
}

function CreatePoolDialog({
  open,
  onOpenChange,
  onCreated,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated: (poolId: string) => void;
}) {
  const { user } = useAuth();
  const [name, setName] = useState("");
  const [emoji, setEmoji] = useState("🎯");
  const [description, setDescription] = useState("");
  const [proofDesc, setProofDesc] = useState("");
  const [cat, setCat] = useState<PoolCategory>("fitness");
  const [stake, setStake] = useState(0.5);
  const [duration, setDuration] = useState(14);
  const [maxPlayers, setMaxPlayers] = useState(10);
  const [isPrivate, setIsPrivate] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const inputClass =
    "w-full rounded-xl border border-white/8 bg-elevated px-3 py-2.5 text-sm text-foreground placeholder:text-faint focus:border-brand-fire focus:outline-none";

  async function handleCreate() {
    if (!user) return;
    if (!name.trim() || !proofDesc.trim()) {
      toast.error("Name and proof requirement are required");
      return;
    }

    setSubmitting(true);
    try {
      const inviteCode = isPrivate
        ? Math.random().toString(36).slice(2, 8).toUpperCase()
        : null;

      const { data, error } = await createPool({
        creator_id: user.id,
        name: name.trim(),
        emoji,
        description: description.trim() || null,
        proof_description: proofDesc.trim(),
        category: cat,
        stake_amount: stake,
        duration_days: duration,
        max_players: maxPlayers,
        is_private: isPrivate,
        invite_code: inviteCode,
        status: "waiting",
      });

      if (error) throw error;
      if (data) {
        // Creator stakes too
        await stakeDemo(user.id, data.id, stake);
        toast.success("Pool created!");
        onCreated(data.id);
      }
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to create pool"
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        <Button
          size="sm"
          className="bg-linear-to-r from-brand-fire to-brand-gold gap-1"
        >
          <Plus size={16} /> Create
        </Button>
      </DialogTrigger>
      <DialogContent className="bg-surface border-white/10 max-w-sm max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-foreground">Create a Pool</DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-2">
          {/* Emoji picker */}
          <div>
            <label className="text-xs text-subtle mb-1.5 block">
              Emoji
            </label>
            <div className="grid grid-cols-8 gap-1.5">
              {EMOJI_OPTIONS.map((e) => (
                <button
                  key={e}
                  onClick={() => setEmoji(e)}
                  className={cn(
                    "text-xl p-1 rounded-lg transition-colors",
                    emoji === e
                      ? "bg-brand-fire/25 ring-1 ring-brand-fire"
                      : "bg-elevated hover:bg-hover"
                  )}
                >
                  {e}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-xs text-subtle mb-1.5 block">
              Pool name
            </label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Morning Run Club"
              className={inputClass}
            />
          </div>

          <div>
            <label className="text-xs text-subtle mb-1.5 block">
              Description (optional)
            </label>
            <input
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Run 2km every morning"
              className={inputClass}
            />
          </div>

          <div>
            <label className="text-xs text-subtle mb-1.5 block">
              What counts as proof?
            </label>
            <input
              value={proofDesc}
              onChange={(e) => setProofDesc(e.target.value)}
              placeholder="Photo of your run route or post-run selfie"
              className={inputClass}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-subtle mb-1.5 block">
                Category
              </label>
              <Select
                value={cat}
                onValueChange={(v) => setCat(v as PoolCategory)}
              >
                <SelectTrigger className="bg-elevated border-white/8 text-foreground">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-elevated border-white/10">
                  {CATEGORIES.filter((c) => c.id !== "all").map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-xs text-subtle mb-1.5 block">
                Max players: {maxPlayers}
              </label>
              <Slider
                value={[maxPlayers]}
                onValueChange={([v]) => setMaxPlayers(v)}
                min={2}
                max={50}
                step={1}
                className="mt-3"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-subtle mb-1.5 block">
                Stake: {stake} SOL
              </label>
              <Slider
                value={[stake * 10]}
                onValueChange={([v]) => setStake(v / 10)}
                min={1}
                max={50}
                step={1}
                className="mt-3"
              />
            </div>
            <div>
              <label className="text-xs text-subtle mb-1.5 block">
                Duration: {duration} days
              </label>
              <Slider
                value={[duration]}
                onValueChange={([v]) => setDuration(v)}
                min={3}
                max={90}
                step={1}
                className="mt-3"
              />
            </div>
          </div>

          <label className="flex items-center gap-2 text-sm text-subtle cursor-pointer">
            <input
              type="checkbox"
              checked={isPrivate}
              onChange={(e) => setIsPrivate(e.target.checked)}
              className="accent-brand-fire"
            />
            Private pool (invite only)
          </label>

          <Button
            onClick={handleCreate}
            disabled={submitting}
            className="w-full bg-linear-to-r from-brand-fire to-brand-gold py-5"
          >
            {submitting ? "Creating..." : `Create & Stake ${stake} SOL`}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
