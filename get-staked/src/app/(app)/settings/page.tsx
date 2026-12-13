"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  LogOut,
  Check,
  Volume2,
  VolumeX,
  User,
  AtSign,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { useAuth } from "@/lib/auth-context";
import type { Database } from "@/lib/database.types";

type Persona = Database["public"]["Enums"]["coach_persona"];

const PERSONAS: {
  id: Persona;
  name: string;
  icon: string;
  desc: string;
  gradient: string;
}[] = [
  {
    id: "drill_sergeant",
    name: "Drill Sergeant",
    icon: "⭐",
    desc: "No excuses. No mercy.",
    gradient: "from-red-500 to-orange-500",
  },
  {
    id: "hype_beast",
    name: "Hype Beast",
    icon: "⚡",
    desc: "LET'S GOOO!",
    gradient: "from-yellow-500 to-orange-500",
  },
  {
    id: "gentle_guide",
    name: "Gentle Guide",
    icon: "🌿",
    desc: "Steady progress. You got this.",
    gradient: "from-teal-500 to-cyan-500",
  },
];

export default function SettingsPage() {
  const router = useRouter();
  const { user, profile, updateProfile, signOut } = useAuth();
  const [displayName, setDisplayName] = useState(
    profile?.display_name || ""
  );
  const [username, setUsername] = useState(profile?.username || "");
  const [saving, setSaving] = useState(false);

  const persona = (profile?.coach_persona as Persona) || "drill_sergeant";
  const voiceEnabled = profile?.coach_voice_enabled ?? true;

  async function handleSaveProfile() {
    setSaving(true);
    const { error } = await updateProfile({
      display_name: displayName.trim() || null,
      username: username.trim() || null,
    });
    setSaving(false);
    if (error) toast.error("Failed to save");
    else toast.success("Profile updated");
  }

  async function handlePersona(p: Persona) {
    const { error } = await updateProfile({ coach_persona: p });
    if (error) toast.error("Failed to update");
    else toast.success(`Coach set to ${PERSONAS.find((x) => x.id === p)?.name}`);
  }

  async function handleSignOut() {
    await signOut();
    router.push("/");
  }

  const inputClass =
    "w-full rounded-xl border border-white/8 bg-elevated px-10 py-3 text-sm text-foreground placeholder:text-faint focus:border-brand-fire focus:outline-none";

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
          <h1 className="text-lg font-600 text-foreground">Settings</h1>
        </div>
      </div>

      <div className="px-4 py-6 space-y-8">
        {/* Profile */}
        <div className="flex flex-col items-center">
          <Avatar className="w-20 h-20 border-2 border-brand-fire/40">
            <AvatarImage src={profile?.avatar_url || undefined} />
            <AvatarFallback className="bg-elevated text-2xl text-subtle">
              {(profile?.display_name || "P").charAt(0).toUpperCase()}
            </AvatarFallback>
          </Avatar>
          <p className="text-foreground font-600 mt-3">
            {profile?.display_name || "Player"}
          </p>
          <p className="text-xs text-faint">{user?.email}</p>
        </div>

        {/* Edit profile */}
        <div className="bg-surface rounded-2xl border border-white/6 p-4 space-y-4">
          <h2 className="font-600 text-foreground text-sm">Profile</h2>
          <div className="relative">
            <User
              size={15}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-faint"
            />
            <input
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Display name"
              className={inputClass}
            />
          </div>
          <div className="relative">
            <AtSign
              size={15}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-faint"
            />
            <input
              value={username}
              onChange={(e) =>
                setUsername(e.target.value.toLowerCase().replace(/\s/g, ""))
              }
              placeholder="username"
              className={inputClass}
            />
          </div>
          <Button
            onClick={handleSaveProfile}
            disabled={saving}
            variant="outline"
            className="w-full border-white/10"
          >
            {saving ? "Saving..." : "Save Profile"}
          </Button>
        </div>

        {/* Coach persona */}
        <div className="bg-surface rounded-2xl border border-white/6 p-4 space-y-4">
          <h2 className="font-600 text-foreground text-sm">AI Coach</h2>

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              {voiceEnabled ? (
                <Volume2 size={16} className="text-brand-fire" />
              ) : (
                <VolumeX size={16} className="text-faint" />
              )}
              <span className="text-sm text-subtle">Voice messages</span>
            </div>
            <Switch
              checked={voiceEnabled}
              onCheckedChange={(v) =>
                updateProfile({ coach_voice_enabled: v })
              }
            />
          </div>

          <div className="space-y-2">
            {PERSONAS.map((p) => (
              <button
                key={p.id}
                onClick={() => handlePersona(p.id)}
                className={cn(
                  "w-full flex items-center gap-3 rounded-xl border p-3 text-left transition-all",
                  persona === p.id
                    ? "border-brand-fire/50 bg-brand-fire/10"
                    : "border-white/6 bg-elevated hover:bg-hover"
                )}
              >
                <div
                  className={cn(
                    "w-10 h-10 rounded-full bg-linear-to-br flex items-center justify-center text-lg",
                    p.gradient
                  )}
                >
                  {p.icon}
                </div>
                <div className="flex-1">
                  <p className="text-sm font-600 text-foreground">{p.name}</p>
                  <p className="text-xs text-faint">{p.desc}</p>
                </div>
                {persona === p.id && (
                  <Check size={16} className="text-brand-fire" />
                )}
              </button>
            ))}
          </div>
        </div>

        {/* Account */}
        <Button
          onClick={handleSignOut}
          variant="outline"
          className="w-full border-danger/30 text-danger hover:bg-danger/10"
        >
          <LogOut size={16} className="mr-2" /> Sign Out
        </Button>

        <p className="text-center text-xs text-faint">
          Get Staked • build for real humans
        </p>
      </div>
    </div>
  );
}
