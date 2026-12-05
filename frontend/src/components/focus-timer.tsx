"use client";

import { Check, Play, Square, Timer } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { clearStudyPresence, setStudyPresence, type CategorySlug } from "@/lib/api";

interface FocusTimerProps {
  challengeId: string;
  categorySlug: CategorySlug;
  onFinishMinutes: (minutes: number) => void;
  onPresenceChanged?: () => void;
}

const PRESETS = [
  { label: "25 min", minutes: 25 },
  { label: "50 min", minutes: 50 },
] as const;

export function FocusTimer({
  challengeId,
  categorySlug,
  onFinishMinutes,
  onPresenceChanged,
}: FocusTimerProps) {
  const [targetMinutes, setTargetMinutes] = useState(25);
  const [running, setRunning] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const startedAtRef = useRef<number | null>(null);

  useEffect(() => {
    if (!running) return;
    if (startedAtRef.current === null) {
      startedAtRef.current = Date.now();
    }
    const update = () => {
      if (startedAtRef.current === null) return;
      setElapsedSeconds(Math.max(0, Math.floor((Date.now() - startedAtRef.current) / 1000)));
    };
    update();
    const interval = setInterval(update, 1000);
    return () => clearInterval(interval);
  }, [running]);

  async function handleStart(minutes: number) {
    setTargetMinutes(minutes);
    startedAtRef.current = Date.now();
    setElapsedSeconds(0);
    setRunning(true);
    try {
      await setStudyPresence(challengeId, categorySlug, minutes);
      onPresenceChanged?.();
    } catch {
      // Presence is best-effort; timer still works locally.
    }
  }

  async function handleStop() {
    const finalElapsed =
      startedAtRef.current !== null
        ? Math.max(0, Math.floor((Date.now() - startedAtRef.current) / 1000))
        : elapsedSeconds;
    startedAtRef.current = null;
    setRunning(false);
    const workedMinutes =
      finalElapsed >= targetMinutes * 60
        ? targetMinutes
        : Math.max(1, Math.round(finalElapsed / 60));
    onFinishMinutes(workedMinutes);
    setElapsedSeconds(0);
    try {
      await clearStudyPresence(challengeId);
      onPresenceChanged?.();
    } catch {
      // Ignore cleanup errors.
    }
  }

  const remaining = Math.max(0, targetMinutes * 60 - elapsedSeconds);
  const completed = running && remaining === 0;
  const mins = String(Math.floor(remaining / 60)).padStart(2, "0");
  const secs = String(remaining % 60).padStart(2, "0");

  if (running) {
    return (
      <div
        className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3 py-2 text-ink-strong transition-colors ${
          completed ? "border-emerald-700/35 bg-emerald-50" : "border-lane bg-well"
        }`}
      >
        <div className="flex items-center gap-2">
          {completed ? (
            <Check className="h-4 w-4 animate-stamp text-success-text" aria-hidden="true" />
          ) : (
            <>
              <span
                className="h-2 w-2 rounded-full bg-accent-bright animate-pulse motion-reduce:animate-none"
                aria-hidden="true"
              />
              <Timer className="h-4 w-4 text-accent-text" aria-hidden="true" />
            </>
          )}
          <span className="font-score text-lg tabular-nums">
            {mins}:{secs}
          </span>
          <span aria-live="polite" className="text-xs text-ink-2">
            {completed
              ? `Bloco de ${targetMinutes} min concluído!`
              : "Sessão ativa · visível para o grupo"}
          </span>
        </div>
        <button
          type="button"
          onClick={() => void handleStop()}
          className="btn btn-sm btn-primary"
        >
          <Square className="h-3 w-3" aria-hidden="true" />
          {completed ? `Registrar ${targetMinutes} min` : "Concluir e preencher tempo"}
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-1.5 text-xs text-ink-2">
      <Timer className="h-3.5 w-3.5 text-accent-text" aria-hidden="true" />
      <span className="font-semibold text-ink-3">Foco:</span>
      {PRESETS.map((preset) => (
        <button
          key={preset.minutes}
          type="button"
          onClick={() => void handleStart(preset.minutes)}
          className="inline-flex min-h-11 items-center gap-1 rounded-lg bg-well px-2.5 py-1 text-[11px] font-semibold text-ink-3 transition-colors hover:bg-lane-soft hover:text-ink-strong sm:min-h-8"
        >
          <Play className="h-2.5 w-2.5" aria-hidden="true" /> {preset.label}
        </button>
      ))}
    </div>
  );
}
