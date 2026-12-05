"use client";

import {
  Check,
  Clock,
  Coffee,
  Copy,
  Flame,
  Info,
  Link2,
  MoreHorizontal,
  Plug,
  Radio,
  RefreshCw,
  Settings2,
  ShieldAlert,
  Sparkles,
  Target,
  Users,
} from "lucide-react";
import { useEffect, useState } from "react";

import { ActionMenu, type ActionMenuItem } from "@/components/action-menu";
import { ChallengeSwitcher } from "@/components/challenge-switcher";
import { WeekCalendar } from "@/components/week-calendar";
import type { ChallengeDetail, ChallengeListItem } from "@/lib/api";
import { CATEGORY_META, formatTimezoneLabel } from "@/lib/categories";
import { pluralDays } from "@/lib/leaderboard";
import { useHorizontalOverflow } from "@/lib/use-horizontal-overflow";
import type { WeekDay, WeekSummary } from "@/lib/week";

interface ChallengeHeroProps {
  challenges: ChallengeListItem[];
  activeChallengeId: string;
  onChangeChallenge: (id: string) => void;
  detail: ChallengeDetail;
  days: WeekDay[];
  summary: WeekSummary;
  todayProgress: number;
  userPointsToday: number;
  streak: number;
  lastGain: { label: string; key: number } | null;

  copiedInvite: boolean;
  onCopyInvite: () => void;
  copiedLink?: boolean;
  onCopyInviteLink?: () => void;
  restOpen: boolean;
  onToggleRest: () => void;
  hasIntegrations: boolean;
  syncing: boolean;
  onSync: () => void;
  onConnectIntegrations: () => void;
  rulesOpen: boolean;
  onToggleRules: () => void;

  isAdmin?: boolean;
  moderationOpen?: boolean;
  onToggleModeration?: () => void;
  manageOpen?: boolean;
  onToggleManage?: () => void;
  wrappedOpen?: boolean;
  onToggleWrapped?: () => void;
}

function getTimeLeftInDay(timezone: string): string | null {
  try {
    const parts = new Intl.DateTimeFormat("en-GB", {
      timeZone: timezone,
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).formatToParts(new Date());
    const h = Number(parts.find((p) => p.type === "hour")?.value ?? 0);
    const m = Number(parts.find((p) => p.type === "minute")?.value ?? 0);
    const totalLeft = Math.max(0, 24 * 60 - (h * 60 + m));
    const hrs = Math.floor(totalLeft / 60);
    const mins = totalLeft % 60;
    return hrs > 0 ? `${hrs}h ${String(mins).padStart(2, "0")}m` : `${mins}m`;
  } catch {
    return null;
  }
}

function ChallengeDayCountdown({ timezone }: { timezone: string }) {
  const [timeLeft, setTimeLeft] = useState<string | null>(() => getTimeLeftInDay(timezone));

  useEffect(() => {
    setTimeLeft(getTimeLeftInDay(timezone));
    const timer = setInterval(() => setTimeLeft(getTimeLeftInDay(timezone)), 60_000);
    return () => clearInterval(timer);
  }, [timezone]);

  if (!timeLeft) return null;
  return (
    <>
      <span aria-hidden="true">·</span>
      <span className="inline-flex items-center gap-1 font-mono text-accent-text">
        <Clock className="h-3 w-3" aria-hidden="true" />
        fecha em {timeLeft}
      </span>
    </>
  );
}

function heroMessage(isMember: boolean, summary: WeekSummary, streak: number): string {
  if (!isMember) return "Você está vendo um desafio aberto. Participe para registrar estudos.";
  if (summary.todayStatus === "studied") return "Meta de hoje cumprida. Amanhã tem mais.";
  if (summary.todayStatus === "rest")
    return "Dia de descanso registrado. Sua ofensiva está protegida.";
  if (summary.checkedInToday) return "Estudo de hoje registrado. Sua ofensiva segue viva.";
  if (streak > 0) return `Registre um estudo hoje para manter ${pluralDays(streak)} de ofensiva.`;
  return "Registre um estudo hoje e comece sua ofensiva.";
}

function CollectiveAndPresenceStrip({
  collectiveGoal,
  collectiveProgress,
  activeStudiers,
  variant,
}: {
  collectiveGoal: number | null;
  collectiveProgress: number;
  activeStudiers: NonNullable<ChallengeDetail["active_studiers"]>;
  variant: "hero" | "mobile";
}) {
  if (!collectiveGoal && activeStudiers.length === 0) return null;

  const isMobile = variant === "mobile";
  const content = (
    <>
      {collectiveGoal && (
        <div
          className={
            isMobile
              ? "flex items-center gap-2.5"
              : "well flex min-w-52 flex-1 items-center gap-2.5 px-3 py-2"
          }
        >
          <span className="font-mono text-[11px] font-bold text-ink-2 uppercase">
            Meta coletiva
          </span>
          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-lane">
            <div
              className="h-full rounded-full bg-gold transition-[width] duration-500 motion-reduce:transition-none"
              style={{
                width: `${Math.min(100, (collectiveProgress / collectiveGoal) * 100)}%`,
              }}
            />
          </div>
          <span className="font-score text-sm text-gold-text">
            {collectiveProgress}/{collectiveGoal}
          </span>
        </div>
      )}

      {activeStudiers.length > 0 && (
        <div
          className={
            isMobile
              ? "flex items-center gap-1.5 text-success-text"
              : "pill-success inline-flex max-w-full items-center gap-1.5 rounded-full px-3 py-1"
          }
        >
          <Radio
            className={`h-3.5 w-3.5 shrink-0 animate-pulse motion-reduce:animate-none ${
              isMobile ? "" : "text-success-text"
            }`}
            aria-hidden="true"
          />
          <span className="min-w-0 break-words">
            <strong className="font-bold">{activeStudiers.length}</strong> estudando agora:{" "}
            {activeStudiers
              .slice(0, 2)
              .map(
                (s) =>
                  `${s.display_name} (${CATEGORY_META[s.category_slug]?.shortLabel ?? s.category_slug})`,
              )
              .join(", ")}
          </span>
        </div>
      )}
    </>
  );

  if (isMobile) {
    return <div className="card flex flex-col gap-2.5 p-4 text-xs">{content}</div>;
  }
  return <div className="hidden flex-wrap items-center gap-3 text-xs lg:flex">{content}</div>;
}

export function ChallengeHero({
  challenges,
  activeChallengeId,
  onChangeChallenge,
  detail,
  days,
  summary,
  todayProgress,
  userPointsToday,
  streak,
  lastGain,
  copiedInvite,
  onCopyInvite,
  copiedLink = false,
  onCopyInviteLink,
  restOpen,
  onToggleRest,
  hasIntegrations,
  syncing,
  onSync,
  onConnectIntegrations,
  rulesOpen,
  onToggleRules,
  isAdmin = false,
  onToggleModeration,
  onToggleManage,
  wrappedOpen = false,
  onToggleWrapped,
}: ChallengeHeroProps) {
  const { challenge } = detail;
  const isMember = challenge.is_member;
  const isCheckinMode = challenge.scoring_mode === "checkin";
  const dailyCap = Math.max(1, challenge.daily_points_cap);
  const goalDone = summary.todayStatus === "studied";
  const resting = summary.todayStatus === "rest";

  const collectiveGoal = challenge.collective_weekly_goal ?? null;
  const collectiveProgress = detail.collective_week_checkins ?? 0;
  const activeStudiers = detail.active_studiers ?? [];
  const pendingReports = detail.pending_reports_count ?? 0;
  const statusPillLabel =
    challenges.length <= 1 ? (isMember ? "Desafio ativo" : "Desafio aberto") : !isMember ? "Desafio aberto" : null;

  const goalValue = isCheckinMode
    ? goalDone
      ? "Concluída"
      : resting
        ? "Descanso"
        : "Pendente"
    : `${userPointsToday}/${dailyCap} pts`;

  const heroBtn = "btn btn-sm btn-secondary shrink-0 min-h-11 lg:min-h-9";
  const { scrollRef: actionScrollRef, hasRightFade: actionHasOverflow } =
    useHorizontalOverflow<HTMLDivElement>(
      `${activeChallengeId}:${isMember}:${hasIntegrations}:${Boolean(onCopyInviteLink)}:${copiedInvite}:${copiedLink}`,
    );

  const secondaryItems: ActionMenuItem[] = [
    ...(onCopyInviteLink
      ? [
          {
            label: copiedInvite
              ? "Código copiado!"
              : `Copiar código (${challenge.invite_code})`,
            icon: copiedInvite ? Check : Copy,
            onSelect: onCopyInvite,
          },
        ]
      : []),
    {
      label: rulesOpen ? "Ocultar regras e pesos" : "Regras e pesos",
      icon: Info,
      onSelect: onToggleRules,
    },
    ...(onToggleWrapped
      ? [
          {
            label: wrappedOpen ? "Ocultar retrospectiva" : "Retrospectiva do desafio",
            icon: Sparkles,
            onSelect: onToggleWrapped,
          },
        ]
      : []),
    ...(isAdmin && onToggleModeration
      ? [
          {
            label:
              pendingReports > 0 ? `Moderação (${pendingReports} pendentes)` : "Moderação",
            icon: ShieldAlert,
            onSelect: onToggleModeration,
          },
        ]
      : []),
    ...(isMember && onToggleManage
      ? [
          {
            label: "Gerenciar desafio",
            icon: Settings2,
            onSelect: onToggleManage,
          },
        ]
      : []),
  ];

  const accentLineClass = goalDone ? "bg-success" : resting ? "bg-grape" : "bg-accent-bright";

  return (
    <section
      aria-labelledby="hero-title"
      className="card relative z-10 border-lane shadow-raised"
    >
      {/* Zona 1: cabeçalho do desafio com meta e ações rápidas */}
      <div
        className={`challenge-hero-topbar ${
          !isMember && !collectiveGoal && activeStudiers.length === 0
            ? "rounded-b-[var(--radius-card)] border-b-0"
            : ""
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            {challenges.length > 1 && (
              <ChallengeSwitcher
                challenges={challenges}
                value={activeChallengeId}
                onChange={onChangeChallenge}
              />
            )}
            {statusPillLabel && (
              <span className="well inline-flex items-center gap-2 rounded-full px-2.5 py-1 font-mono text-[11px] font-bold tracking-wider text-ink-3 uppercase">
                <span
                  aria-hidden="true"
                  className={`h-2 w-2 rounded-full ${accentLineClass}`}
                />
                {statusPillLabel}
              </span>
            )}
            <p className="flex flex-wrap items-center gap-x-2 text-xs text-ink-2">
              <span className="font-semibold text-ink-strong">
                {isCheckinMode ? "Modo Check-in" : "Modo Pontuação"}
              </span>
              <span aria-hidden="true">·</span>
              <span>{formatTimezoneLabel(challenge.timezone)}</span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1">
                <Users className="h-3.5 w-3.5" aria-hidden="true" />
                {challenge.members_count}
                <span className="sr-only"> participantes</span>
              </span>
              {!goalDone && !resting && isMember && (
                <ChallengeDayCountdown timezone={challenge.timezone} />
              )}
            </p>
          </div>
        </div>

        <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
          <div className="min-w-0 flex-1">
            <h1
              id="hero-title"
              className="min-w-0 break-words text-xl leading-tight font-extrabold tracking-tight text-balance text-ink-strong sm:text-[2rem]"
            >
              {challenge.title}
            </h1>
            <p className="mt-1 hidden text-sm text-ink-2 sm:block">
              {heroMessage(isMember, summary, streak)}
            </p>
          </div>

          <div className="flex items-center justify-between gap-2 lg:shrink-0">
            <div
              ref={actionScrollRef}
              className={`no-scrollbar flex min-w-0 flex-1 items-center gap-2 overflow-x-auto md:flex-wrap md:overflow-visible md:pr-0 ${
                actionHasOverflow ? "scroll-fade-x pr-4 md:no-scroll-fade" : "pr-0"
              }`}
            >
              {onCopyInviteLink ? (
                <button
                  type="button"
                  onClick={onCopyInviteLink}
                  aria-label={
                    copiedLink
                      ? "Link do desafio copiado"
                      : `Copiar link de convite do desafio ${challenge.title}`
                  }
                  className={heroBtn}
                >
                  {copiedLink ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-success-text" aria-hidden="true" /> Link
                      copiado
                    </>
                  ) : (
                    <>
                      <Link2 className="h-3.5 w-3.5" aria-hidden="true" /> Convidar
                    </>
                  )}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onCopyInvite}
                  aria-label={
                    copiedInvite
                      ? "Código de convite copiado"
                      : `Copiar código de convite ${challenge.invite_code}`
                  }
                  className={`${heroBtn} font-mono`}
                >
                  {copiedInvite ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-success-text" aria-hidden="true" /> Copiado
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" /> Convite:{" "}
                      {challenge.invite_code}
                    </>
                  )}
                </button>
              )}

              {isMember && (
                <button
                  type="button"
                  aria-expanded={restOpen}
                  onClick={onToggleRest}
                  disabled={detail.rest_days_remaining_this_week <= 0}
                  className={`${heroBtn} hover:border-grape/50`}
                >
                  <Coffee className="h-3.5 w-3.5 text-grape-text" aria-hidden="true" />
                  Descansar hoje ({detail.rest_days_remaining_this_week}/sem)
                </button>
              )}

              {isMember &&
                (hasIntegrations ? (
                  <button type="button" disabled={syncing} onClick={onSync} className={heroBtn}>
                    <RefreshCw
                      className={`h-3.5 w-3.5 ${syncing ? "animate-spin" : ""}`}
                      aria-hidden="true"
                    />
                    {syncing ? "Sincronizando..." : "Sincronizar"}
                  </button>
                ) : (
                  <button type="button" onClick={onConnectIntegrations} className={heroBtn}>
                    <Plug className="h-3.5 w-3.5" aria-hidden="true" /> Conectar GitHub/LeetCode
                  </button>
                ))}
            </div>

            <ActionMenu
              label="Mais opções do desafio"
              triggerClassName={`${heroBtn} px-2.5`}
              trigger={
                <span className="inline-flex items-center gap-1.5">
                  <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
                  <span className="hidden sm:inline">Mais</span>
                  {isAdmin && pendingReports > 0 && (
                    <span className="rounded-full bg-amber-700 px-1.5 py-px font-score text-[11px] text-white dark:text-shell">
                      {pendingReports}
                    </span>
                  )}
                </span>
              }
              items={secondaryItems}
            />
          </div>
        </div>
      </div>

      {/* Zona 2: bento de 3 colunas (Meta em destaque, Ofensiva, Semana) */}
      {isMember && (
        <div className="challenge-hero-bento">
          <div className="well flex items-center gap-3 p-3 sm:gap-3.5 sm:p-4">
            <span
              className={`hidden h-11 w-11 shrink-0 items-center justify-center rounded-full transition-colors min-[400px]:inline-flex ${
                goalDone
                  ? "bg-success text-shell"
                  : resting
                    ? "bg-grape/15 text-grape-text ring-1 ring-grape/35"
                    : "border border-lane bg-card text-accent-text"
              }`}
            >
              {goalDone ? (
                <Check className="h-5 w-5" strokeWidth={3} aria-hidden="true" />
              ) : resting ? (
                <Coffee className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Target className="h-5 w-5" aria-hidden="true" />
              )}
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-x-2">
                <span className="eyebrow">Meta de hoje</span>
                {lastGain && (
                  <span
                    key={lastGain.key}
                    className="animate-rise-in rounded-full bg-success px-2 py-px font-score text-xs text-shell"
                  >
                    {lastGain.label}
                  </span>
                )}
              </div>
              <p
                key={`goal-${userPointsToday}-${summary.todayStatus}`}
                className={`mt-1 font-score text-2xl leading-none sm:text-[1.75rem] ${
                  goalDone
                    ? "text-success-text"
                    : resting
                      ? "text-grape-text"
                      : "text-ink-strong"
                } ${lastGain ? "animate-stamp" : ""}`}
              >
                {goalValue}
              </p>
              <div
                role="progressbar"
                aria-label="Meta de hoje"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(todayProgress * 100)}
                aria-valuetext={
                  isCheckinMode
                    ? goalDone
                      ? "Check-in de hoje concluído"
                      : resting
                        ? "Dia de descanso registrado"
                        : "Check-in de hoje pendente"
                    : `${userPointsToday} de ${dailyCap} pontos`
                }
                className="mt-2 h-2 overflow-hidden rounded-full bg-lane"
              >
                <div
                  className={`h-full rounded-full transition-[width] duration-700 ease-out motion-reduce:transition-none ${accentLineClass}`}
                  style={{ width: `${todayProgress * 100}%` }}
                />
              </div>
            </div>
          </div>

          <div className="well flex items-center gap-3 p-3 sm:gap-3.5 sm:p-4">
            <span className="hidden h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gold/15 text-gold-text ring-1 ring-gold/40 min-[400px]:inline-flex">
              <Flame
                className={`h-5 w-5 ${streak > 0 ? "animate-flicker" : ""}`}
                aria-hidden="true"
              />
            </span>
            <div className="min-w-0">
              <span className="eyebrow">Ofensiva atual</span>
              <p
                key={`streak-${streak}`}
                className={`mt-1 font-score text-2xl leading-none text-ink-strong sm:text-[1.75rem] ${
                  lastGain ? "animate-stamp" : ""
                }`}
              >
                {pluralDays(streak)}
              </p>
              <p className="mt-1.5 hidden text-[11px] text-ink-2 sm:block">
                {summary.checkedInToday
                  ? "Estudo de hoje garantido"
                  : resting
                    ? "Protegida pelo descanso"
                    : streak > 0
                      ? "Valendo para manter hoje"
                      : "Comece hoje com 1 estudo"}
              </p>
            </div>
          </div>

          <div className="hidden lg:block">
            <WeekCalendar
              days={days}
              summary={summary}
              todayProgress={todayProgress}
              tone="well"
              className="flex h-full flex-col justify-between"
            />
          </div>
        </div>
      )}

      {(collectiveGoal || activeStudiers.length > 0) && (
        <div className="challenge-hero-presence hidden lg:block">
          <CollectiveAndPresenceStrip
            collectiveGoal={collectiveGoal}
            collectiveProgress={collectiveProgress}
            activeStudiers={activeStudiers}
            variant="hero"
          />
        </div>
      )}
    </section>
  );
}

/** Bloco móvel (< lg) exibido abaixo do formulário para liberar a 1ª dobra para o check-in. */
export function ChallengeMobileContext({
  detail,
  days,
  summary,
  todayProgress,
}: {
  detail: ChallengeDetail;
  days: WeekDay[];
  summary: WeekSummary;
  todayProgress: number;
}) {
  const { challenge } = detail;
  const collectiveGoal = challenge.collective_weekly_goal ?? null;
  const collectiveProgress = detail.collective_week_checkins ?? 0;
  const activeStudiers = detail.active_studiers ?? [];

  return (
    <div className="flex flex-col gap-3 lg:hidden">
      {challenge.is_member && (
        <WeekCalendar
          days={days}
          summary={summary}
          todayProgress={todayProgress}
          tone="card"
        />
      )}

      <CollectiveAndPresenceStrip
        collectiveGoal={collectiveGoal}
        collectiveProgress={collectiveProgress}
        activeStudiers={activeStudiers}
        variant="mobile"
      />
    </div>
  );
}

export function ChallengeHeroSkeleton() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="card flex flex-col gap-4 p-6"
    >
      <span className="sr-only">Carregando desafio...</span>
      <div className="flex flex-col gap-2.5 border-b border-lane-soft pb-4">
        <div className="h-6 w-36 animate-pulse rounded-full bg-well motion-reduce:animate-none" />
        <div className="h-8 w-2/3 animate-pulse rounded-lg bg-well motion-reduce:animate-none" />
      </div>
      <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_18.5rem] lg:gap-4 xl:grid-cols-[minmax(0,1fr)_20.5rem]">
        <div className="grid grid-cols-2 gap-3">
          <div className="h-24 animate-pulse rounded-2xl bg-well motion-reduce:animate-none" />
          <div className="h-24 animate-pulse rounded-2xl bg-well motion-reduce:animate-none" />
        </div>
        <div className="hidden h-24 animate-pulse rounded-2xl bg-well motion-reduce:animate-none lg:block" />
      </div>
    </div>
  );
}
