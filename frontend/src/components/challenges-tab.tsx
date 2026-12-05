"use client";

import {
  ArrowLeft,
  ArrowRight,
  CalendarRange,
  Check,
  ChevronDown,
  Eye,
  Globe,
  KeyRound,
  Link2,
  Lock,
  Plus,
  Sparkles,
  Swords,
  UserPlus,
  Users,
} from "lucide-react";
import { useState, type FormEvent } from "react";

import { CategoryIcon } from "@/components/lane-badge";
import { EmptyState, Notice, PageHeader } from "@/components/ui";
import {
  createChallenge,
  joinChallenge,
  previewChallengeInvite,
  type CategorySlug,
  type ChallengeListItem,
  type ChallengePreview,
  type ScoringMode,
  type Visibility,
} from "@/lib/api";
import { formatTimezoneLabel } from "@/lib/categories";
import { buildChallengeInviteUrl } from "@/lib/invite";
import { useKeyedClipboardFeedback } from "@/lib/use-clipboard";

interface ChallengesTabProps {
  challenges: ChallengeListItem[];
  activeChallengeId: string;
  onSelectChallenge: (challengeId: string) => void;
  onRefreshChallenges: (selectId?: string) => Promise<void>;
}

const TIMEZONE_OPTIONS = [
  { value: "America/Sao_Paulo", label: "Brasília / São Paulo (GMT-3)" },
  { value: "America/Manaus", label: "Manaus (GMT-4)" },
  { value: "America/Cuiaba", label: "Cuiabá (GMT-4)" },
  { value: "America/Rio_Branco", label: "Rio Branco (GMT-5)" },
  { value: "America/Fortaleza", label: "Fortaleza / Nordeste (GMT-3)" },
  { value: "UTC", label: "UTC (GMT+0)" },
  { value: "America/New_York", label: "Nova York (EST)" },
  { value: "Europe/Lisbon", label: "Lisboa (WET)" },
  { value: "Europe/London", label: "Londres (GMT)" },
];

function detectDefaultTimezone(): string {
  try {
    const detected = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (TIMEZONE_OPTIONS.some((opt) => opt.value === detected)) return detected;
  } catch {
    // Fallback below
  }
  return "America/Sao_Paulo";
}

function todayIsoInTimezone(timezone: string): string {
  try {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone: timezone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(new Date());
  } catch {
    return new Date().toISOString().slice(0, 10);
  }
}

function addDaysIso(baseIso: string, days: number): string {
  const dt = new Date(`${baseIso}T00:00:00Z`);
  return new Date(dt.getTime() + days * 86_400_000).toISOString().slice(0, 10);
}

const DEFAULT_CATEGORY_CONFIGS: Array<{
  category_slug: CategorySlug;
  label: string;
  is_enabled: boolean;
  base_points: number;
  daily_cap: number;
}> = [
  { category_slug: "leetcode", label: "LeetCode", is_enabled: true, base_points: 10, daily_cap: 70 },
  { category_slug: "project", label: "Projeto", is_enabled: true, base_points: 15, daily_cap: 50 },
  { category_slug: "books", label: "Livros", is_enabled: true, base_points: 15, daily_cap: 40 },
  {
    category_slug: "esw",
    label: "ESW (Eng. de Software)",
    is_enabled: true,
    base_points: 15,
    daily_cap: 50,
  },
  { category_slug: "data", label: "Dados", is_enabled: true, base_points: 15, daily_cap: 50 },
];

export function ChallengesTab({
  challenges,
  activeChallengeId,
  onSelectChallenge,
  onRefreshChallenges,
}: ChallengesTabProps) {
  const [inviteCode, setInviteCode] = useState("");
  const [preview, setPreview] = useState<ChallengePreview | null>(null);
  const { copiedKey: copiedLinkId, copy: copyChallengeLink } = useKeyedClipboardFeedback();
  const [joinError, setJoinError] = useState<string | null>(null);
  const [joining, setJoining] = useState(false);

  const [step, setStep] = useState<1 | 2>(1);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [visibility, setVisibility] = useState<Visibility>("private");
  const [scoringMode, setScoringMode] = useState<ScoringMode>("points");
  const [timezone, setTimezone] = useState(detectDefaultTimezone);
  const [durationPreset, setDurationPreset] = useState<"30d" | "90d" | "continuous" | "custom">(
    "30d",
  );
  const [startDate, setStartDate] = useState(() => todayIsoInTimezone(detectDefaultTimezone()));
  const [endDate, setEndDate] = useState(() =>
    addDaysIso(todayIsoInTimezone(detectDefaultTimezone()), 30),
  );
  const [restDaysPerWeek, setRestDaysPerWeek] = useState("1");
  const [dailyPointsCap, setDailyPointsCap] = useState("100");
  const [collectiveGoal, setCollectiveGoal] = useState("");
  const [showAdvancedWeights, setShowAdvancedWeights] = useState(false);
  const [catConfigs, setCatConfigs] = useState(DEFAULT_CATEGORY_CONFIGS);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  function handlePresetChange(preset: "30d" | "90d" | "continuous" | "custom") {
    setDurationPreset(preset);
    if (preset === "continuous") {
      setEndDate("");
      return;
    }
    if (preset === "30d" || preset === "90d") {
      const days = preset === "30d" ? 30 : 90;
      const base = startDate || todayIsoInTimezone(timezone);
      setEndDate(addDaysIso(base, days));
    }
  }

  function applyQuickTemplate(preset: "consistency" | "interview" | "reading") {
    setCreateError(null);
    if (preset === "consistency") {
      setScoringMode("checkin");
      setRestDaysPerWeek("1");
      setDurationPreset("30d");
      const base = todayIsoInTimezone(timezone);
      setStartDate(base);
      setEndDate(addDaysIso(base, 30));
      setCatConfigs(DEFAULT_CATEGORY_CONFIGS.map((c) => ({ ...c, is_enabled: true })));
    } else if (preset === "interview") {
      setScoringMode("points");
      setDailyPointsCap("100");
      setRestDaysPerWeek("1");
      setCatConfigs(
        DEFAULT_CATEGORY_CONFIGS.map((c) => ({
          ...c,
          is_enabled: c.category_slug === "leetcode" || c.category_slug === "project" || c.category_slug === "esw",
        })),
      );
    } else {
      setScoringMode("points");
      setDailyPointsCap("80");
      setRestDaysPerWeek("2");
      setCatConfigs(
        DEFAULT_CATEGORY_CONFIGS.map((c) => ({
          ...c,
          is_enabled: c.category_slug === "books" || c.category_slug === "esw" || c.category_slug === "data",
        })),
      );
    }
  }

  async function handlePreviewCode() {
    if (!inviteCode.trim()) return;
    setJoinError(null);
    setPreview(null);
    setJoining(true);
    try {
      const data = await previewChallengeInvite(inviteCode.trim());
      setPreview(data);
    } catch (err) {
      setJoinError(err instanceof Error ? err.message : "Código não encontrado.");
    } finally {
      setJoining(false);
    }
  }

  async function handleJoinByCode(event: FormEvent) {
    event.preventDefault();
    if (!inviteCode.trim()) return;
    setJoinError(null);
    setJoining(true);
    try {
      const joined = await joinChallenge({ invite_code: inviteCode.trim() });
      setInviteCode("");
      setPreview(null);
      await onRefreshChallenges(joined.id);
    } catch (err) {
      setJoinError(err instanceof Error ? err.message : "Código inválido.");
    } finally {
      setJoining(false);
    }
  }

  async function handleJoinPublic(challengeId: string) {
    setJoinError(null);
    setJoining(true);
    try {
      const joined = await joinChallenge({ challenge_id: challengeId });
      await onRefreshChallenges(joined.id);
    } catch (err) {
      setJoinError(err instanceof Error ? err.message : "Não foi possível entrar.");
    } finally {
      setJoining(false);
    }
  }

  function handleNextStep() {
    if (!title.trim()) {
      setCreateError("Informe o nome do desafio para avançar.");
      return;
    }
    setCreateError(null);
    setStep(2);
  }

  async function handleCreateChallenge(event: FormEvent) {
    event.preventDefault();
    if (step === 1) {
      handleNextStep();
      return;
    }
    if (!title.trim()) {
      setCreateError("Informe o nome do desafio.");
      setStep(1);
      return;
    }
    if (!catConfigs.some((c) => c.is_enabled)) {
      setCreateError("Ative pelo menos uma categoria para o desafio.");
      return;
    }
    if (durationPreset !== "continuous" && startDate && endDate && endDate < startDate) {
      setCreateError("A data de término não pode ser anterior à data de início.");
      return;
    }

    const parsedCap = Number(dailyPointsCap);
    const globalCap = Number.isFinite(parsedCap) && parsedCap >= 10 ? parsedCap : 100;
    if (scoringMode === "points") {
      const invalidCap = catConfigs.find((c) => c.is_enabled && c.daily_cap > globalCap);
      if (invalidCap) {
        setCreateError(
          `O teto de "${invalidCap.label}" (${invalidCap.daily_cap}) não pode ultrapassar o teto global (${globalCap} pts/dia).`,
        );
        return;
      }
      const invalidBase = catConfigs.find((c) => c.is_enabled && c.base_points > c.daily_cap);
      if (invalidBase) {
        setCreateError(
          `Os pontos base de "${invalidBase.label}" (${invalidBase.base_points}) não podem superar seu teto diário (${invalidBase.daily_cap}).`,
        );
        return;
      }
    }

    setCreateError(null);
    setCreating(true);
    try {
      const created = await createChallenge({
        title: title.trim(),
        description: description.trim() || undefined,
        visibility,
        scoring_mode: scoringMode,
        timezone,
        start_date: startDate || undefined,
        end_date: durationPreset === "continuous" ? null : endDate || null,
        rest_days_per_week: Math.max(0, Number(restDaysPerWeek) || 0),
        daily_points_cap: globalCap,
        collective_weekly_goal: collectiveGoal ? Number(collectiveGoal) : null,
        category_configs: catConfigs.map((c) => ({
          category_slug: c.category_slug,
          is_enabled: c.is_enabled,
          base_points: c.base_points,
          daily_cap: c.daily_cap,
        })),
      });
      setTitle("");
      setDescription("");
      setCollectiveGoal("");
      setStep(1);
      await onRefreshChallenges(created.id);
    } catch (err) {
      setCreateError(err instanceof Error ? err.message : "Erro ao criar desafio.");
    } finally {
      setCreating(false);
    }
  }

  const mine = challenges.filter((c) => c.is_member);
  const open = challenges.filter((c) => !c.is_member);

  function renderChallenge(ch: ChallengeListItem) {
    const isActive = ch.id === activeChallengeId;
    return (
      <li
        key={ch.id}
        className={`card flex flex-col gap-3 p-4 transition-shadow ${
          isActive ? "ring-2 ring-accent-bright" : "hover:shadow-raised"
        }`}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="flex flex-wrap items-center gap-2 font-bold text-ink-strong">
              {ch.title}
              {isActive && (
                <span className="rounded-full bg-accent px-2 py-px text-[10px] font-bold tracking-wide text-white uppercase">
                  Ativo
                </span>
              )}
              {ch.member_role === "admin" && (
                <span className="well rounded-full px-2 py-px font-mono text-[10px] text-ink-2">
                  admin
                </span>
              )}
            </h3>
            {ch.description && <p className="mt-1 text-sm text-ink-2">{ch.description}</p>}
          </div>
          <span className="well inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold text-ink-3">
            {ch.visibility === "private" ? (
              <>
                <Lock className="h-3 w-3" aria-hidden="true" /> Privado
              </>
            ) : (
              <>
                <Globe className="h-3 w-3" aria-hidden="true" /> Aberto
              </>
            )}
          </span>
        </div>

        <dl className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-ink-2">
          <div className="rounded-md bg-accent/10 px-2 py-0.5 font-semibold text-accent-strong">
            <dt className="sr-only">Modo</dt>
            <dd>{ch.scoring_mode === "checkin" ? "Modo Check-in" : "Modo Pontuação"}</dd>
          </div>
          <div className="inline-flex items-center gap-1">
            <dt className="sr-only">Período</dt>
            <CalendarRange className="h-3.5 w-3.5" aria-hidden="true" />
            <dd className="font-mono">
              {ch.start_date} {ch.end_date ? `→ ${ch.end_date}` : "· contínuo"}
            </dd>
          </div>
          <div className="inline-flex items-center gap-1 tabular-nums">
            <dt className="sr-only">Participantes</dt>
            <Users className="h-3.5 w-3.5" aria-hidden="true" />
            <dd>{ch.members_count}</dd>
          </div>
          <div>
            <dt className="sr-only">Fuso horário</dt>
            <dd>{formatTimezoneLabel(ch.timezone)}</dd>
          </div>
          <div className="font-mono">
            <dt className="inline">Convite: </dt>
            <dd className="inline font-semibold text-ink-strong">{ch.invite_code}</dd>
          </div>
        </dl>

        <div className="flex flex-wrap justify-end gap-2">
          <button
            type="button"
            onClick={() => void copyChallengeLink(ch.id, buildChallengeInviteUrl(ch.invite_code))}
            className="btn btn-sm btn-secondary"
          >
            {copiedLinkId === ch.id ? (
              <>
                <Check className="h-3.5 w-3.5 text-success-text" aria-hidden="true" /> Link copiado
              </>
            ) : (
              <>
                <Link2 className="h-3.5 w-3.5" aria-hidden="true" /> Copiar link
              </>
            )}
          </button>
          {ch.is_member ? (
            <button
              type="button"
              onClick={() => onSelectChallenge(ch.id)}
              className="btn btn-sm btn-dark"
            >
              {isActive ? "Ir para o desafio" : "Abrir desafio"}
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          ) : (
            <button
              type="button"
              disabled={joining}
              onClick={() => void handleJoinPublic(ch.id)}
              className="btn btn-sm btn-primary"
            >
              <UserPlus className="h-3.5 w-3.5" aria-hidden="true" /> Participar
            </button>
          )}
        </div>
      </li>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        icon={Swords}
        title="Desafios"
        description="Entre por convite, participe de desafios abertos ou crie o do seu grupo."
      />

      <div className="grid items-start gap-6 lg:grid-cols-2">
        <section className="flex min-w-0 flex-col gap-5">
          <form
            onSubmit={handleJoinByCode}
            aria-labelledby="join-title"
            className="card flex flex-col gap-3 p-5"
          >
            <h2 id="join-title" className="section-title">
              <KeyRound className="h-5 w-5 text-accent-text" aria-hidden="true" />
              Entrar com código de convite
            </h2>
            <div className="flex flex-wrap gap-2">
              <input
                type="text"
                value={inviteCode}
                onChange={(e) => {
                  setInviteCode(e.target.value.toUpperCase());
                  setPreview(null);
                }}
                placeholder="Ex.: CODERATS"
                aria-label="Código de convite do grupo"
                aria-invalid={joinError ? true : undefined}
                aria-describedby={joinError ? "join-challenge-error" : undefined}
                className="field min-w-36 flex-1 font-mono uppercase"
              />
              <button
                type="button"
                disabled={joining || !inviteCode.trim()}
                onClick={() => void handlePreviewCode()}
                className="btn btn-secondary"
              >
                <Eye className="h-4 w-4" aria-hidden="true" /> Ver
              </button>
              <button
                type="submit"
                disabled={joining || !inviteCode.trim()}
                className="btn btn-primary"
              >
                Entrar
              </button>
            </div>
            {preview && (
              <div className="well animate-reveal p-3 text-xs text-ink-3">
                <p className="font-bold text-ink-strong">{preview.title}</p>
                {preview.description && <p className="mt-0.5 text-ink-2">{preview.description}</p>}
                <p className="mt-1.5 font-mono text-[11px] text-ink-muted">
                  {preview.scoring_mode === "checkin"
                    ? "Modo Check-in"
                    : `Modo Pontuação (teto ${preview.daily_points_cap} pts/dia)`}{" "}
                  · {formatTimezoneLabel(preview.timezone)} · {preview.members_count}{" "}
                  participante(s) · {preview.rest_days_per_week} descanso(s)/sem
                </p>
              </div>
            )}
            {joinError && (
              <Notice id="join-challenge-error" tone="error" onDismiss={() => setJoinError(null)}>
                {joinError}
              </Notice>
            )}
          </form>

          {challenges.length === 0 ? (
            <EmptyState icon={Swords} title="Nenhum desafio encontrado ainda">
              Crie o primeiro ao lado ou entre com um código de convite.
            </EmptyState>
          ) : (
            <>
              {mine.length > 0 && (
                <div className="flex flex-col gap-3">
                  <h2 className="eyebrow">Seus desafios ({mine.length})</h2>
                  <ul className="flex flex-col gap-3">{mine.map(renderChallenge)}</ul>
                </div>
              )}
              {open.length > 0 && (
                <div className="flex flex-col gap-3">
                  <h2 className="eyebrow">Abertos para a comunidade ({open.length})</h2>
                  <ul className="flex flex-col gap-3">{open.map(renderChallenge)}</ul>
                </div>
              )}
            </>
          )}
        </section>

        <section className="min-w-0">
          <form
            onSubmit={handleCreateChallenge}
            aria-labelledby="create-title"
            className="card flex flex-col gap-4 p-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 id="create-title" className="section-title">
                <Plus className="h-5 w-5 text-accent-text" aria-hidden="true" />
                Criar novo desafio
              </h2>
              <span className="font-mono text-xs font-semibold text-ink-2">
                Etapa {step} de 2
              </span>
            </div>

            {step === 1 ? (
              <>
                <div className="well flex flex-col gap-2 p-3">
                  <p className="flex items-center gap-1.5 text-xs font-semibold text-ink-strong">
                    <Sparkles className="h-3.5 w-3.5 text-accent-text" aria-hidden="true" />
                    Modelos rápidos (opcional)
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => applyQuickTemplate("consistency")}
                      className="btn btn-sm btn-secondary"
                    >
                      Constância 30d (Check-in)
                    </button>
                    <button
                      type="button"
                      onClick={() => applyQuickTemplate("interview")}
                      className="btn btn-sm btn-secondary"
                    >
                      Prep. Entrevistas (LeetCode + Proj)
                    </button>
                    <button
                      type="button"
                      onClick={() => applyQuickTemplate("reading")}
                      className="btn btn-sm btn-secondary"
                    >
                      Clube de Leitura & Dados
                    </button>
                  </div>
                </div>

                <label className="field-label">
                  Nome do desafio *
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Ex.: Clube ESW + LeetCode 2026"
                    aria-invalid={createError ? true : undefined}
                    aria-describedby={createError ? "create-challenge-error" : undefined}
                    className="field"
                    required
                  />
                </label>

                <label className="field-label">
                  Descrição (opcional)
                  <textarea
                    rows={2}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Regras e foco do grupo..."
                    className="field py-2.5"
                  />
                </label>

                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="field-label">
                    Visibilidade
                    <select
                      value={visibility}
                      onChange={(e) => setVisibility(e.target.value as Visibility)}
                      className="field"
                    >
                      <option value="private">Privado (convite)</option>
                      <option value="public">Aberto (comunidade)</option>
                    </select>
                  </label>

                  <label className="field-label">
                    Tipo de pontuação
                    <select
                      value={scoringMode}
                      onChange={(e) => setScoringMode(e.target.value as ScoringMode)}
                      className="field"
                    >
                      <option value="points">Modo Pontuação (pesos + teto)</option>
                      <option value="checkin">Modo Check-in (1 estudo/dia = 1 pt)</option>
                    </select>
                  </label>
                </div>

                <p className="well px-3 py-2 text-xs text-ink-2">
                  {scoringMode === "checkin"
                    ? "Modo Check-in: recompensa constância pura (1 check-in válido no dia = +1 ponto, independente da categoria)."
                    : "Modo Pontuação: cada atividade soma pontos pelo peso da categoria até o teto diário anti-farm."}
                </p>

                <p className="text-[11px] text-ink-muted">* campo obrigatório</p>

                {createError && (
                  <Notice id="create-challenge-error" tone="error" onDismiss={() => setCreateError(null)}>
                    {createError}
                  </Notice>
                )}

                <button type="button" onClick={handleNextStep} className="btn btn-primary">
                  Próximo: Datas, fuso e regras <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </>
            ) : (
              <>
                <div className="grid gap-3 sm:grid-cols-3">
                  <label className="field-label">
                    Duração
                    <select
                      value={durationPreset}
                      onChange={(e) =>
                        handlePresetChange(
                          e.target.value as "30d" | "90d" | "continuous" | "custom",
                        )
                      }
                      className="field"
                    >
                      <option value="30d">30 dias</option>
                      <option value="90d">90 dias</option>
                      <option value="continuous">Contínuo (sem fim)</option>
                      <option value="custom">Personalizado</option>
                    </select>
                  </label>

                  <label className="field-label">
                    Início
                    <input
                      type="date"
                      value={startDate}
                      onChange={(e) => {
                        setStartDate(e.target.value);
                        setDurationPreset("custom");
                      }}
                      className="field"
                    />
                  </label>

                  <label className="field-label">
                    Término
                    <input
                      type="date"
                      value={endDate}
                      disabled={durationPreset === "continuous"}
                      onChange={(e) => {
                        setEndDate(e.target.value);
                        setDurationPreset("custom");
                      }}
                      aria-invalid={createError ? true : undefined}
                      aria-describedby={createError ? "create-challenge-error" : undefined}
                      className="field"
                    />
                  </label>
                </div>

                <div className="grid gap-3 sm:grid-cols-3">
                  <label className="field-label">
                    Fuso horário
                    <select
                      value={timezone}
                      onChange={(e) => setTimezone(e.target.value)}
                      className="field"
                    >
                      {TIMEZONE_OPTIONS.map((tz) => (
                        <option key={tz.value} value={tz.value}>
                          {tz.label}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="field-label">
                    Descansos por semana
                    <input
                      type="number"
                      min={0}
                      max={7}
                      value={restDaysPerWeek}
                      onChange={(e) => setRestDaysPerWeek(e.target.value)}
                      className="field tabular-nums"
                    />
                  </label>

                  {scoringMode === "points" ? (
                    <label className="field-label">
                      Teto diário global (pts)
                      <input
                        type="number"
                        min={10}
                        max={2000}
                        value={dailyPointsCap}
                        onChange={(e) => setDailyPointsCap(e.target.value)}
                        aria-invalid={createError ? true : undefined}
                        aria-describedby={createError ? "create-challenge-error" : undefined}
                        className="field tabular-nums"
                      />
                    </label>
                  ) : (
                    <label className="field-label">
                      Meta coletiva / sem
                      <input
                        type="number"
                        min={1}
                        max={5000}
                        placeholder="Opcional"
                        value={collectiveGoal}
                        onChange={(e) => setCollectiveGoal(e.target.value)}
                        className="field tabular-nums"
                      />
                    </label>
                  )}
                </div>

                <div className="well p-3">
                  <button
                    type="button"
                    aria-expanded={showAdvancedWeights}
                    onClick={() => setShowAdvancedWeights((prev) => !prev)}
                    className="flex min-h-11 w-full items-center justify-between rounded-lg text-xs font-semibold text-ink-strong hover:text-accent-text sm:min-h-9"
                  >
                    <span>
                      Personalizar categorias {scoringMode === "points" ? "e pesos" : ""} (opcional)
                    </span>
                    <ChevronDown
                      className={`h-4 w-4 transition-transform ${showAdvancedWeights ? "rotate-180" : ""}`}
                      aria-hidden="true"
                    />
                  </button>

                  {showAdvancedWeights && (
                    <div className="animate-reveal mt-3 space-y-2 border-t border-lane pt-3">
                      {catConfigs.map((cfg, idx) => (
                        <div
                          key={cfg.category_slug}
                          className="flex flex-col gap-2 rounded-xl bg-card p-3"
                        >
                          <label className="flex min-h-11 items-center gap-2.5 text-xs font-semibold text-ink-strong sm:min-h-8">
                            <input
                              type="checkbox"
                              checked={cfg.is_enabled}
                              onChange={(e) => {
                                const next = [...catConfigs];
                                next[idx] = { ...cfg, is_enabled: e.target.checked };
                                setCatConfigs(next);
                              }}
                              className="h-4 w-4 accent-accent"
                            />
                            <CategoryIcon slug={cfg.category_slug} />
                            {cfg.label}
                          </label>
                          {scoringMode === "points" && cfg.is_enabled && (
                            <div className="grid grid-cols-2 gap-3 pl-6">
                              <label className="flex flex-col gap-1 text-[11px] font-medium text-ink-2">
                                Pontos base
                                <input
                                  type="number"
                                  min={1}
                                  value={cfg.base_points}
                                  onChange={(e) => {
                                    const next = [...catConfigs];
                                    next[idx] = {
                                      ...cfg,
                                      base_points: Number(e.target.value) || 1,
                                    };
                                    setCatConfigs(next);
                                  }}
                                  className="field min-h-9 text-xs tabular-nums"
                                />
                              </label>
                              <label className="flex flex-col gap-1 text-[11px] font-medium text-ink-2">
                                Teto diário (pts)
                                <input
                                  type="number"
                                  min={1}
                                  value={cfg.daily_cap}
                                  onChange={(e) => {
                                    const next = [...catConfigs];
                                    next[idx] = {
                                      ...cfg,
                                      daily_cap: Number(e.target.value) || 1,
                                    };
                                    setCatConfigs(next);
                                  }}
                                  className="field min-h-9 text-xs tabular-nums"
                                />
                              </label>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {createError && (
                  <Notice id="create-challenge-error" tone="error" onDismiss={() => setCreateError(null)}>
                    {createError}
                  </Notice>
                )}

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setCreateError(null);
                      setStep(1);
                    }}
                    className="btn btn-secondary"
                  >
                    <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Voltar
                  </button>
                  <button type="submit" disabled={creating} className="btn btn-primary flex-1">
                    {creating ? "Criando..." : "Criar desafio"}
                  </button>
                </div>
              </>
            )}
          </form>
        </section>
      </div>
    </div>
  );
}
