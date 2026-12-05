"use client";

import { Download, Sparkles, Trophy, X } from "lucide-react";
import { useEffect, useState } from "react";

import { ErrorState, LoadingState } from "@/components/ui";
import { fetchChallengeSummary, type ChallengeSummary } from "@/lib/api";
import { CATEGORY_META } from "@/lib/categories";

interface ChallengeWrappedModalProps {
  challengeId: string;
  onClose: () => void;
}

const WRAPPED_PALETTE = {
  bg: "#111827",
  cardBg: "#1B2333",
  accent: "#F4511E",
  accentSoft: "#FF8A65",
  textPrimary: "#FFFFFF",
  textHeading: "#F3F4F7",
  textSecondary: "#E2E8F0",
  textLabel: "#CBD5E1",
  textMuted: "#94A3B8",
  gold: "#FBBF24",
  success: "#34D399",
  grape: "#A78BFA",
} as const;

function fitCanvasText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let end = text.length;
  while (end > 1 && ctx.measureText(`${text.slice(0, end)}…`).width > maxWidth) {
    end -= 1;
  }
  return `${text.slice(0, end)}…`;
}

/** Resolve as famílias tipográficas carregadas no documento para desenhar no Canvas 2D. */
function resolveCanvasFonts(): { sans: string; mono: string } {
  if (typeof document === "undefined" || typeof getComputedStyle !== "function") {
    return {
      sans: '"Archivo", system-ui, sans-serif',
      mono: '"JetBrains Mono", ui-monospace, monospace',
    };
  }
  const rootStyles = getComputedStyle(document.documentElement);
  const bodyStyles = getComputedStyle(document.body);
  const sansVar = rootStyles.getPropertyValue("--font-sans").trim();
  const monoVar = rootStyles.getPropertyValue("--font-mono").trim();
  const bodySans = bodyStyles.fontFamily.trim();

  return {
    sans: sansVar
      ? `${sansVar}, ui-sans-serif, system-ui, sans-serif`
      : bodySans || '"Archivo", system-ui, sans-serif',
    mono: monoVar
      ? `${monoVar}, ui-monospace, SFMono-Regular, monospace`
      : '"JetBrains Mono", ui-monospace, SFMono-Regular, monospace',
  };
}

export function ChallengeWrappedModal({ challengeId, onClose }: ChallengeWrappedModalProps) {
  const [summary, setSummary] = useState<ChallengeSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [downloadingPng, setDownloadingPng] = useState(false);

  const [reloadSeq, setReloadSeq] = useState(0);

  useEffect(() => {
    setLoading(true);
    setError(null);
    fetchChallengeSummary(challengeId)
      .then(setSummary)
      .catch((err) =>
        setError(err instanceof Error ? err.message : "Erro ao gerar retrospectiva."),
      )
      .finally(() => setLoading(false));
  }, [challengeId, reloadSeq]);

  async function handleDownloadPng() {
    if (!summary || downloadingPng) return;
    setDownloadingPng(true);
    try {
      const fonts = resolveCanvasFonts();
      if ("fonts" in document && document.fonts) {
        await Promise.allSettled([
          document.fonts.ready,
          ...(typeof document.fonts.load === "function"
            ? [
                document.fonts.load(`800 44px ${fonts.sans}`),
                document.fonts.load(`700 22px ${fonts.mono}`),
                document.fonts.load(`500 22px ${fonts.mono}`),
              ]
            : []),
        ]);
      }

      const canvas = document.createElement("canvas");
      canvas.width = 1080;
      canvas.height = 620;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      // Navy shell background
      ctx.fillStyle = WRAPPED_PALETTE.bg;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Brand accent bar
      ctx.fillStyle = WRAPPED_PALETTE.accent;
      ctx.fillRect(0, 0, canvas.width, 12);

      ctx.fillStyle = WRAPPED_PALETTE.accentSoft;
      ctx.font = `700 22px ${fonts.mono}`;
      ctx.fillText("BRAINRATS · RETROSPECTIVA DO DESAFIO", 64, 78);

      ctx.fillStyle = WRAPPED_PALETTE.textPrimary;
      ctx.font = `800 44px ${fonts.sans}`;
      ctx.fillText(fitCanvasText(ctx, summary.challenge_title, canvas.width - 128), 64, 140);

      ctx.fillStyle = WRAPPED_PALETTE.textMuted;
      ctx.font = `500 22px ${fonts.mono}`;
      const range = summary.end_date
        ? `${summary.start_date} → ${summary.end_date}`
        : `Início em ${summary.start_date} · contínuo`;
      ctx.fillText(range, 64, 184);

      // Stats cards
      const cards = [
        { label: "ESTUDOS DO GRUPO", value: String(summary.total_checkins), color: WRAPPED_PALETTE.gold },
        { label: "PARTICIPANTES", value: String(summary.participants_count), color: WRAPPED_PALETTE.success },
        {
          label: "SUA POSIÇÃO",
          value: summary.my_position ? `${summary.my_position}º` : "—",
          color: WRAPPED_PALETTE.accentSoft,
        },
        {
          label: "SUA OFENSIVA",
          value: summary.my_entry ? `${summary.my_entry.current_streak}d` : "0d",
          color: WRAPPED_PALETTE.grape,
        },
      ];
      cards.forEach((card, i) => {
        const x = 64 + i * 242;
        ctx.fillStyle = WRAPPED_PALETTE.cardBg;
        ctx.fillRect(x, 232, 224, 130);
        ctx.fillStyle = card.color;
        ctx.font = `800 48px ${fonts.sans}`;
        ctx.fillText(card.value, x + 22, 302);
        ctx.fillStyle = WRAPPED_PALETTE.textLabel;
        ctx.font = `700 14px ${fonts.mono}`;
        ctx.fillText(card.label, x + 22, 338);
      });

      // Podium
      ctx.fillStyle = WRAPPED_PALETTE.textHeading;
      ctx.font = `800 24px ${fonts.sans}`;
      ctx.fillText("Pódio atual", 64, 422);
      summary.podium.slice(0, 3).forEach((entry, idx) => {
        const y = 466 + idx * 42;
        ctx.fillStyle = idx === 0 ? WRAPPED_PALETTE.gold : WRAPPED_PALETTE.textSecondary;
        ctx.font = `700 22px ${fonts.mono}`;
        const pts =
          summary.scoring_mode === "checkin"
            ? `${entry.total_points} chk`
            : `${entry.total_points} pts`;
        ctx.fillText(
          fitCanvasText(
            ctx,
            `${idx + 1}º  ${entry.display_name}  ·  ${pts}  ·  ${entry.current_streak}d`,
            canvas.width - 128,
          ),
          64,
          y,
        );
      });

      canvas.toBlob((blob) => {
        if (!blob) return;
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = `brainrats-retrospectiva-${summary.challenge_id.slice(0, 8)}.png`;
        document.body.appendChild(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      }, "image/png");
    } finally {
      setDownloadingPng(false);
    }
  }

  return (
    <section
      aria-labelledby="wrapped-title"
      className="card animate-reveal flex w-full flex-col gap-4 p-4 sm:p-5"
    >
      <div className="flex items-center justify-between gap-3">
        <h2 id="wrapped-title" className="section-title">
          <Sparkles className="h-5 w-5 text-accent-text" aria-hidden="true" />
          Retrospectiva do desafio
        </h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="Fechar retrospectiva"
          className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-lane bg-card text-ink-2 transition-colors hover:border-lane-strong hover:text-ink-strong sm:h-9 sm:w-9"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {error ? (
        <ErrorState message={error} onRetry={() => setReloadSeq((n) => n + 1)} />
      ) : loading || !summary ? (
        <LoadingState label="Montando retrospectiva..." />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="well p-3">
              <span className="block font-score text-2xl text-gold-text">
                {summary.total_checkins}
              </span>
              <span className="text-xs text-ink-2">estudos do grupo</span>
            </div>
            <div className="well p-3">
              <span className="block font-score text-2xl text-ink-strong">
                {summary.participants_count}
              </span>
              <span className="text-xs text-ink-2">participantes</span>
            </div>
            <div className="well p-3">
              <span className="block font-score text-2xl text-accent-text">
                {summary.my_position ? `${summary.my_position}º` : "—"}
              </span>
              <span className="text-xs text-ink-2">sua posição</span>
            </div>
            <div className="well p-3">
              <span className="block font-score text-2xl text-ink-strong">
                {summary.top_category_slug
                  ? CATEGORY_META[summary.top_category_slug]?.shortLabel ?? summary.top_category_slug
                  : "—"}
              </span>
              <span className="text-xs text-ink-2">frente mais ativa</span>
            </div>
          </div>

          {summary.podium.length > 0 && (
            <div className="well p-3.5">
              <p className="eyebrow mb-2 flex items-center gap-1.5">
                <Trophy className="h-3.5 w-3.5 text-gold-text" aria-hidden="true" /> Destaques do
                pódio
              </p>
              <ol className="space-y-1.5 text-sm">
                {summary.podium.map((entry, idx) => (
                  <li key={entry.user_id} className="flex items-center justify-between gap-2">
                    <span className="truncate font-semibold text-ink-strong">
                      {idx + 1}º {entry.display_name}{" "}
                      <span className="font-mono text-xs text-ink-muted">@{entry.username}</span>
                    </span>
                    <span className="shrink-0 font-score text-base text-gold-text">
                      {entry.total_points} {summary.scoring_mode === "checkin" ? "chk" : "pts"}
                    </span>
                  </li>
                ))}
              </ol>
            </div>
          )}

          <div className="flex justify-end">
            <button
              type="button"
              disabled={downloadingPng}
              onClick={() => void handleDownloadPng()}
              className="btn btn-sm btn-primary"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              {downloadingPng ? "Gerando card PNG..." : "Baixar card PNG para compartilhar"}
            </button>
          </div>
        </>
      )}
    </section>
  );
}
