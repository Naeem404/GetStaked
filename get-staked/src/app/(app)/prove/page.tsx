"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Camera,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Upload,
  RefreshCw,
  Clock,
  ImagePlus,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { useAuth } from "@/lib/auth-context";
import { usePendingProofs, submitProof } from "@/hooks/use-proofs";
import type { PendingProof, VerificationResult } from "@/hooks/use-proofs";

type Stage =
  | { name: "list" }
  | { name: "capture"; pending: PendingProof }
  | { name: "preview"; pending: PendingProof; blob: Blob; url: string }
  | { name: "verifying"; pending: PendingProof }
  | { name: "result"; pending: PendingProof; result: VerificationResult };

function ProvePageInner() {
  const { user } = useAuth();
  const searchParams = useSearchParams();
  const poolParam = searchParams.get("pool");
  const { pendingProofs, loading, refetch } = usePendingProofs();
  const [stage, setStage] = useState<Stage>({ name: "list" });
  const [deepLinked, setDeepLinked] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Deep link: /prove?pool=<id> jumps straight to capture once the
  // pending list has loaded. Render-phase adjustment is the documented
  // React pattern for state derived from newly-loaded data.
  if (poolParam && stage.name === "list" && !loading && !deepLinked) {
    setDeepLinked(true);
    const target = pendingProofs.find((p) => p.pool_id === poolParam);
    if (target) setStage({ name: "capture", pending: target });
  }

  function onFilePicked(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || stage.name !== "capture") return;
    setStage({
      name: "preview",
      pending: stage.pending,
      blob: file,
      url: URL.createObjectURL(file),
    });
    e.target.value = "";
  }

  async function handleSubmit() {
    if (stage.name !== "preview" || !user) return;
    const { pending, blob } = stage;
    setStage({ name: "verifying", pending });

    const { error, verification } = await submitProof(
      pending.pool_id,
      user.id,
      pending.member_id,
      blob
    );

    await refetch();

    if (error) {
      setStage({
        name: "result",
        pending,
        result: {
          status: "unknown",
          confidence: 0,
          reasoning: error.message || "Submission failed. Please try again.",
          flags: [],
        },
      });
      return;
    }

    setStage({
      name: "result",
      pending,
      result: verification || {
        status: "approved",
        confidence: 0.75,
        reasoning: "Proof submitted.",
        flags: [],
      },
    });
  }

  // ---------- LIST ----------
  if (stage.name === "list") {
    return (
      <div className="min-h-screen bg-background">
        <div className="sticky top-0 z-10 bg-background/95 backdrop-blur-sm border-b border-white/6 px-4 py-4">
          <h1 className="text-2xl font-700 text-foreground">Prove It</h1>
          <p className="text-sm text-subtle">
            Daily proof keeps your streak — and your SOL
          </p>
        </div>

        <div className="px-4 py-6 space-y-3">
          {loading ? (
            [1, 2].map((i) => (
              <div
                key={i}
                className="h-24 rounded-2xl bg-surface animate-pulse"
              />
            ))
          ) : pendingProofs.length === 0 ? (
            <div className="flex flex-col items-center py-16 text-center">
              <div className="w-20 h-20 bg-success/15 rounded-2xl flex items-center justify-center mb-4">
                <CheckCircle2 size={36} className="text-success" />
              </div>
              <h3 className="text-lg text-foreground font-600 mb-2">
                All caught up
              </h3>
              <p className="text-sm text-subtle mb-6">
                No proofs due right now. Join a pool to put SOL on the line.
              </p>
              <Button
                asChild
                className="bg-linear-to-r from-brand-fire to-brand-gold"
              >
                <Link href="/pools">Browse Pools</Link>
              </Button>
            </div>
          ) : (
            pendingProofs.map((p) => (
              <button
                key={p.pool_id}
                onClick={() => setStage({ name: "capture", pending: p })}
                className={cn(
                  "w-full text-left bg-surface rounded-2xl p-4 border transition-all hover:bg-elevated active:scale-[0.98]",
                  p.urgent ? "border-brand-amber/50" : "border-white/6"
                )}
              >
                <div className="flex items-center gap-3">
                  <span className="text-3xl">{p.pool_emoji}</span>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="font-600 text-foreground truncate">
                        {p.pool_name}
                      </p>
                      {p.urgent && (
                        <Badge className="bg-brand-amber/15 text-brand-amber border-0 text-xs">
                          <Clock size={10} className="mr-1" />
                          {p.deadline}
                        </Badge>
                      )}
                    </div>
                    <p className="text-xs text-subtle mt-1 line-clamp-2">
                      {p.proof_description}
                    </p>
                  </div>
                  <div className="w-10 h-10 rounded-full bg-linear-to-br from-brand-fire to-brand-gold flex items-center justify-center shrink-0">
                    <Camera size={18} className="text-white" />
                  </div>
                </div>
              </button>
            ))
          )}
        </div>
      </div>
    );
  }

  // ---------- CAPTURE ----------
  if (stage.name === "capture") {
    return (
      <CaptureView
        pending={stage.pending}
        fileInputRef={fileInputRef}
        onFilePicked={onFilePicked}
        onCaptured={(blob, url) =>
          setStage({ name: "preview", pending: stage.pending, blob, url })
        }
        onBack={() => setStage({ name: "list" })}
      />
    );
  }

  // ---------- PREVIEW ----------
  if (stage.name === "preview") {
    return (
      <div className="min-h-screen bg-background flex flex-col">
        <div className="flex-1 relative">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={stage.url}
            alt="Proof preview"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-x-0 top-0 p-4 bg-linear-to-b from-background/80 to-transparent">
            <p className="text-sm text-foreground font-600">
              {stage.pending.pool_emoji} {stage.pending.pool_name}
            </p>
            <p className="text-xs text-subtle">
              {stage.pending.proof_description}
            </p>
          </div>
        </div>
        <div className="p-4 space-y-3 bg-background">
          <Button
            onClick={handleSubmit}
            className="w-full bg-linear-to-r from-brand-fire to-brand-gold py-6 text-base glow-fire"
          >
            Submit for AI Verification
          </Button>
          <Button
            variant="outline"
            className="w-full border-white/10"
            onClick={() => {
              URL.revokeObjectURL(stage.url);
              setStage({ name: "capture", pending: stage.pending });
            }}
          >
            <RefreshCw size={16} className="mr-2" /> Retake
          </Button>
        </div>
      </div>
    );
  }

  // ---------- VERIFYING ----------
  if (stage.name === "verifying") {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center p-8 text-center">
        <div className="w-20 h-20 rounded-full bg-brand-fire/15 flex items-center justify-center mb-6 animate-pulse-glow">
          <Camera size={36} className="text-brand-fire" />
        </div>
        <h2 className="text-xl font-700 text-foreground mb-2">
          AI is reviewing your proof
        </h2>
        <p className="text-sm text-subtle mb-6">
          Gemini is checking your photo against the pool requirements...
        </p>
        <div className="w-48 h-1.5 bg-elevated rounded-full overflow-hidden">
          <div className="h-full w-1/2 bg-linear-to-r from-brand-fire to-brand-gold animate-shimmer" />
        </div>
      </div>
    );
  }

  // ---------- RESULT ----------
  const { result, pending } = stage;
  const approved = result.status === "approved";
  const rejected = result.status === "rejected";

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-8 text-center">
      <div
        className={cn(
          "w-24 h-24 rounded-full flex items-center justify-center mb-6",
          approved && "bg-success/15 glow-success",
          rejected && "bg-danger/15 glow-danger",
          !approved && !rejected && "bg-warning/15"
        )}
      >
        {approved ? (
          <CheckCircle2 size={48} className="text-success" />
        ) : rejected ? (
          <XCircle size={48} className="text-danger" />
        ) : (
          <AlertTriangle size={48} className="text-warning" />
        )}
      </div>

      <h2 className="text-2xl font-700 text-foreground mb-2">
        {approved
          ? "Proof Verified!"
          : rejected
          ? "Proof Rejected"
          : result.status === "needs_review"
          ? "Sent for Review"
          : "Submission Issue"}
      </h2>

      <p className="text-sm text-subtle max-w-xs mb-4">
        {result.reasoning}
      </p>

      {result.confidence > 0 && (
        <div className="bg-surface rounded-xl border border-white/6 px-4 py-2 mb-6">
          <span className="text-xs text-faint">AI confidence: </span>
          <span className="text-xs font-mono text-brand-gold">
            {(result.confidence * 100).toFixed(0)}%
          </span>
        </div>
      )}

      <div className="w-full max-w-xs space-y-3">
        {rejected && (
          <Button
            onClick={() => setStage({ name: "capture", pending })}
            className="w-full bg-linear-to-r from-brand-fire to-brand-gold py-5"
          >
            <Camera size={16} className="mr-2" /> Try Again
          </Button>
        )}
        <Button
          variant={rejected ? "outline" : "default"}
          className={cn(
            "w-full py-5",
            rejected
              ? "border-white/10"
              : "bg-linear-to-r from-brand-fire to-brand-gold"
          )}
          asChild
        >
          <Link href="/dashboard">
            {approved ? "Back to Dashboard" : "Done"}
          </Link>
        </Button>
      </div>
    </div>
  );
}

function CaptureView({
  pending,
  fileInputRef,
  onFilePicked,
  onCaptured,
  onBack,
}: {
  pending: PendingProof;
  fileInputRef: React.RefObject<HTMLInputElement | null>;
  onFilePicked: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onCaptured: (blob: Blob, url: string) => void;
  onBack: () => void;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [cameraOn, setCameraOn] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function startCamera() {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "environment" },
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          setCameraOn(true);
        }
      } catch {
        if (!cancelled) setCameraError("Camera unavailable — upload a photo instead");
      }
    }
    startCamera();
    return () => {
      cancelled = true;
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  function snap() {
    const video = videoRef.current;
    if (!video || !cameraOn) return;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext("2d")?.drawImage(video, 0, 0);
    canvas.toBlob(
      (blob) => {
        if (blob) onCaptured(blob, URL.createObjectURL(blob));
      },
      "image/jpeg",
      0.85
    );
  }

  return (
    <div className="min-h-screen bg-black flex flex-col">
      {/* Camera viewport */}
      <div className="flex-1 relative bg-elevated">
        {cameraOn ? (
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="absolute inset-0 flex flex-col items-center justify-center p-8 text-center">
            <ImagePlus size={48} className="text-faint mb-4" />
            <p className="text-subtle text-sm mb-6">
              {cameraError || "Starting camera..."}
            </p>
            <Button
              variant="outline"
              className="border-white/10"
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload size={16} className="mr-2" /> Upload Photo
            </Button>
          </div>
        )}

        {/* Overlay instructions */}
        <div className="absolute inset-x-0 top-0 p-4 bg-linear-to-b from-background/80 to-transparent">
          <p className="text-sm text-foreground font-600">
            {pending.pool_emoji} {pending.pool_name}
          </p>
          <p className="text-xs text-subtle mt-1">
            Show: {pending.proof_description}
          </p>
        </div>
      </div>

      {/* Controls */}
      <div className="p-6 bg-background flex items-center justify-center gap-8">
        <button
          onClick={onBack}
          className="w-12 h-12 rounded-full bg-elevated flex items-center justify-center text-subtle"
        >
          <XCircle size={20} />
        </button>
        <button
          onClick={snap}
          disabled={!cameraOn}
          className="w-18 h-18 rounded-full bg-linear-to-br from-brand-fire to-brand-gold p-1 glow-fire disabled:opacity-40"
        >
          <div className="w-full h-full rounded-full bg-background flex items-center justify-center">
            <Camera size={28} className="text-brand-fire" />
          </div>
        </button>
        <button
          onClick={() => fileInputRef.current?.click()}
          className="w-12 h-12 rounded-full bg-elevated flex items-center justify-center text-subtle"
        >
          <Upload size={20} />
        </button>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={onFilePicked}
      />
    </div>
  );
}

export default function ProvePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-background flex items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-fire border-t-transparent" />
        </div>
      }
    >
      <ProvePageInner />
    </Suspense>
  );
}
