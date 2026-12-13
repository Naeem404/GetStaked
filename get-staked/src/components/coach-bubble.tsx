"use client";

import { useState } from "react";
import {
  Mic,
  MessageCircle,
  Play,
  Square,
  Check,
  Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import { useCoach } from "@/hooks/use-coach";
import type { CoachPersona } from "@/hooks/use-coach";
import { useAuth } from "@/lib/auth-context";
import { toast } from "sonner";

interface PersonaConfig {
  id: CoachPersona;
  name: string;
  gradient: string;
  icon: string;
  description: string;
}

const personas: PersonaConfig[] = [
  {
    id: "drill_sergeant",
    name: "Drill Sergeant",
    gradient: "from-red-500 to-orange-500",
    icon: "⭐",
    description: "No excuses. No mercy.",
  },
  {
    id: "hype_beast",
    name: "Hype Beast",
    gradient: "from-yellow-500 to-orange-500",
    icon: "⚡",
    description: "LET'S GOOO!",
  },
  {
    id: "gentle_guide",
    name: "Gentle Guide",
    gradient: "from-teal-500 to-cyan-500",
    icon: "🌿",
    description: "Steady progress. You got this.",
  },
];

export function CoachBubble() {
  const { updateProfile } = useAuth();
  const { message, speaking, loading, persona, trigger, speak, dismiss } =
    useCoach();
  const [open, setOpen] = useState(false);
  const [pickingPersona, setPickingPersona] = useState(false);

  const currentPersona = personas.find((p) => p.id === persona)!;

  function handleOpen(next: boolean) {
    setOpen(next);
    if (next && !message && !loading) {
      // Fetch a fresh coach message when opened
      trigger("idle_reminder");
    }
  }

  async function handlePersonaChange(p: CoachPersona) {
    const { error } = await updateProfile({ coach_persona: p });
    if (error) {
      toast.error("Couldn't switch coach");
    } else {
      setPickingPersona(false);
      trigger("milestone_streak");
    }
  }

  const quickActions: { label: string; trigger: string }[] = [
    { label: "Motivate Me", trigger: "motivate_me" },
    { label: "How Am I Doing?", trigger: "how_am_i_doing" },
    { label: "SOS — About to Slip", trigger: "sos_help" },
  ];

  return (
    <>
      {/* Floating Bubble */}
      <button
        onClick={() => handleOpen(true)}
        className={cn(
          "fixed bottom-20 right-4 z-40",
          "w-12 h-12 rounded-full flex items-center justify-center",
          "bg-linear-to-br",
          currentPersona.gradient,
          "border-2 border-white/20",
          "animate-bubble-breathe",
          "cursor-pointer transition-all duration-200 hover:scale-110"
        )}
      >
        {speaking && (
          <>
            <div className="absolute inset-0 rounded-full border-2 border-white/40 animate-ping" />
            <div
              className="absolute inset-0 rounded-full border-2 border-white/30 animate-ping"
              style={{ animationDelay: "0.2s" }}
            />
          </>
        )}

        {message && !open && (
          <div className="absolute -top-1 -right-1 w-3 h-3 bg-brand-gold rounded-full border-2 border-background" />
        )}

        <Mic size={20} className="text-white" />
      </button>

      {/* Interaction Sheet */}
      <Sheet open={open} onOpenChange={handleOpen}>
        <SheetContent
          side="bottom"
          className="h-[70vh] rounded-t-3xl bg-surface border-t border-white/6"
        >
          <div className="h-full flex flex-col">
            <SheetHeader className="text-left pb-4">
              <div className="flex items-center gap-3">
                <div
                  className={cn(
                    "w-12 h-12 rounded-full flex items-center justify-center text-2xl bg-linear-to-br",
                    currentPersona.gradient
                  )}
                >
                  {currentPersona.icon}
                </div>
                <div>
                  <SheetTitle className="text-lg text-foreground">
                    {currentPersona.name}
                  </SheetTitle>
                  <button
                    onClick={() => setPickingPersona(!pickingPersona)}
                    className="text-xs text-brand-fire hover:underline"
                  >
                    Change coach
                  </button>
                </div>
              </div>
            </SheetHeader>

            {/* Persona picker */}
            {pickingPersona && (
              <div className="space-y-2 pb-4">
                {personas.map((p) => (
                  <button
                    key={p.id}
                    onClick={() => handlePersonaChange(p.id)}
                    className={cn(
                      "w-full flex items-center gap-3 rounded-xl border p-3 text-left transition-all",
                      p.id === persona
                        ? "border-brand-fire/50 bg-brand-fire/10"
                        : "border-white/6 bg-elevated hover:bg-hover"
                    )}
                  >
                    <div
                      className={cn(
                        "w-9 h-9 rounded-full bg-linear-to-br flex items-center justify-center text-base",
                        p.gradient
                      )}
                    >
                      {p.icon}
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-600 text-foreground">{p.name}</p>
                      <p className="text-xs text-faint">{p.description}</p>
                    </div>
                    {p.id === persona && (
                      <Check size={14} className="text-brand-fire" />
                    )}
                  </button>
                ))}
              </div>
            )}

            {/* Message */}
            <div className="flex-1 flex flex-col gap-4 min-h-0">
              <div className="bg-elevated rounded-2xl p-4">
                {loading ? (
                  <div className="flex items-center gap-2 text-subtle">
                    <Loader2 size={16} className="animate-spin" />
                    <span className="text-sm">Coach is thinking...</span>
                  </div>
                ) : (
                  <>
                    <p className="text-foreground text-base">
                      {message ||
                        "Tap an action below to hear from your coach."}
                    </p>
                    {message && (
                      <div className="flex items-center gap-2 mt-3">
                        <Button
                          size="sm"
                          variant="ghost"
                          className="text-faint p-2 h-auto"
                          onClick={() =>
                            speaking ? dismiss() : speak()
                          }
                        >
                          {speaking ? (
                            <Square size={16} />
                          ) : (
                            <Play size={16} />
                          )}
                        </Button>
                        <div className="flex gap-1 items-end h-6">
                          {[1, 2, 3, 4, 5].map((i) => (
                            <div
                              key={i}
                              className={cn(
                                "w-1 rounded-full transition-all",
                                speaking
                                  ? "bg-brand-fire animate-pulse"
                                  : "bg-muted/40"
                              )}
                              style={{
                                height: `${8 + ((i * 7) % 14)}px`,
                                animationDelay: `${i * 0.1}s`,
                              }}
                            />
                          ))}
                        </div>
                      </div>
                    )}
                  </>
                )}
              </div>

              {/* Quick Actions */}
              <div className="space-y-2">
                {quickActions.map((a) => (
                  <Button
                    key={a.trigger}
                    variant="outline"
                    disabled={loading}
                    className="w-full justify-start gap-2 bg-elevated border-white/6"
                    onClick={() =>
                      trigger(a.trigger as Parameters<typeof trigger>[0])
                    }
                  >
                    <MessageCircle size={16} />
                    {a.label}
                  </Button>
                ))}
              </div>
            </div>
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}
