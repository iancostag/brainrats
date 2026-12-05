"use client";

import { Bell, Coffee, Compass, Plus, Swords } from "lucide-react";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";

import { AppShell, type StreakSnapshot, type TabId } from "@/components/app-shell";
import {
  ChallengeHero,
  ChallengeHeroSkeleton,
  ChallengeMobileContext,
} from "@/components/challenge-hero";
import { CheckinForm } from "@/components/checkin-form";
import { GroupFeed } from "@/components/group-feed";
import { Milestones } from "@/components/milestones";
import { Scoreboard } from "@/components/scoreboard";
import { EmptyState, ErrorState, LoadingState, Notice } from "@/components/ui";
import {
  clearStoredToken,
  fetchChallengeDetail,
  fetchChallengeFeed,
  fetchChallenges,
  joinChallenge,
  nudgeMember,
  registerRestDay,
  syncIntegrations,
  updateProfile,
  type ChallengeDetail,
  type ChallengeListItem,
  type CheckIn,
  type User,
} from "@/lib/api";
import { formatPointsLabel } from "@/lib/categories";
import {
  buildChallengeInviteUrl,
  clearPendingInvite,
  getPendingInvite,
  getStoredLastChallengeId,
  setStoredLastChallengeId,
} from "@/lib/invite";
import { sortLeaderboard, type LeaderboardSort } from "@/lib/leaderboard";
import { OFFLINE_QUEUE_FLUSHED_EVENT } from "@/lib/offline-queue";
import { useClipboardFeedback } from "@/lib/use-clipboard";
import { getChallengeWeekDays, summarizeWeek } from "@/lib/week";

const DiaryTab = dynamic(() => import("@/components/diary-tab").then((m) => m.DiaryTab), {
  loading: () => <LoadingState label="Carregando diário..." />,
});
const RankingTab = dynamic(() => import("@/components/ranking-tab").then((m) => m.RankingTab), {
  loading: () => <LoadingState label="Carregando ranking..." />,
});
const ChallengesTab = dynamic(
  () => import("@/components/challenges-tab").then((m) => m.ChallengesTab),
  { loading: () => <LoadingState label="Carregando desafios..." /> },
);
const IntegrationsTab = dynamic(
  () => import("@/components/integrations-tab").then((m) => m.IntegrationsTab),
  { loading: () => <LoadingState label="Carregando integrações..." /> },
);
const SettingsTab = dynamic(() => import("@/components/settings-tab").then((m) => m.SettingsTab), {
  loading: () => <LoadingState label="Carregando configurações..." />,
});
const ChallengeManageModal = dynamic(() =>
  import("@/components/challenge-manage-modal").then((m) => m.ChallengeManageModal),
);
const ChallengeWrappedModal = dynamic(() =>
  import("@/components/challenge-wrapped-modal").then((m) => m.ChallengeWrappedModal),
);
const ModerationPanel = dynamic(() =>
  import("@/components/moderation-panel").then((m) => m.ModerationPanel),
);
const RulesPanel = dynamic(() =>
  import("@/components/rules-panel").then((m) => m.RulesPanel),
);
const UserProfileModal = dynamic(() =>
  import("@/components/user-profile-modal").then((m) => m.UserProfileModal),
);

interface DashboardProps {
  user: User;
  initialNotice?: { ok: boolean; text: string } | null;
  onUserUpdated: (user: User) => void;
  onLogout: () => void;
}

const FEED_PAGE_SIZE = 30;
const HOME_SCOREBOARD_LIMIT = 5;

function mapTabParam(paramTab: string | null): TabId | null {
  if (paramTab === "home" || paramTab === "active") return "home";
  if (paramTab === "progress" || paramTab === "diary") return "progress";
  if (paramTab === "ranking") return "ranking";
  if (paramTab === "challenges" || paramTab === "explore") return "challenges";
  if (paramTab === "integrations") return "integrations";
  if (paramTab === "settings") return "settings";
  return null;
}

export function Dashboard({ user, initialNotice = null, onUserUpdated, onLogout }: DashboardProps) {
  const [tab, setTab] = useState<TabId>("home");
  const [challenges, setChallenges] = useState<ChallengeListItem[]>([]);
  const [activeChallengeId, setActiveChallengeId] = useState<string>("");
  const [detail, setDetail] = useState<ChallengeDetail | null>(null);
  const [feed, setFeed] = useState<CheckIn[]>([]);

  const [loadingChallenges, setLoadingChallenges] = useState(true);
  const [challengesError, setChallengesError] = useState<string | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);

  const { copied: copiedCode, copy: copyCode } = useClipboardFeedback();
  const { copied: copiedLink, copy: copyLink } = useClipboardFeedback();
  const [inviteNotice, setInviteNotice] = useState<{ ok: boolean; text: string } | null>(
    initialNotice,
  );
  const [showRules, setShowRules] = useState(false);
  const [showModeration, setShowModeration] = useState(false);
  const [showManage, setShowManage] = useState(false);
  const [showWrapped, setShowWrapped] = useState(false);
  const [confirmRestDay, setConfirmRestDay] = useState(false);
  const [restingBusy, setRestingBusy] = useState(false);
  const [restFeedback, setRestFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [quickSyncing, setQuickSyncing] = useState(false);
  const [quickSyncMsg, setQuickSyncMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [nudgeFeedback, setNudgeFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [feedMoreError, setFeedMoreError] = useState<string | null>(null);
  const [lastGain, setLastGain] = useState<{ label: string; key: number } | null>(null);
  const [badgeRefreshKey, setBadgeRefreshKey] = useState(0);
  const [profileUsername, setProfileUsername] = useState<string | null>(null);

  const [feedFilter, setFeedFilter] = useState<string>("all");
  const [hasMoreFeed, setHasMoreFeed] = useState(false);
  const [loadingMoreFeed, setLoadingMoreFeed] = useState(false);
  const [leaderboardSort, setLeaderboardSort] = useState<LeaderboardSort>("points");

  const activeReqSeq = useRef(0);
  const initialChallengeParamRef = useRef<string | null>(null);

  const switchTab = useCallback((next: TabId, pushHistory = true) => {
    setTab(next);
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "instant" });
      const params = new URLSearchParams(window.location.search);
      if (next === "home") {
        params.delete("tab");
      } else {
        params.set("tab", next);
      }
      const qs = params.toString();
      const nextUrl = qs ? `${window.location.pathname}?${qs}` : window.location.pathname;
      if (pushHistory && window.location.search !== (qs ? `?${qs}` : "")) {
        window.history.pushState({ tab: next }, "", nextUrl);
      }
    }
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const mappedTab = mapTabParam(params.get("tab"));
    if (mappedTab) {
      setTab(mappedTab);
    }
    const chParam = params.get("challenge");
    if (chParam) {
      initialChallengeParamRef.current = chParam;
    }

    const onPopState = () => {
      const nextParams = new URLSearchParams(window.location.search);
      setTab(mapTabParam(nextParams.get("tab")) ?? "home");
      const urlChallenge = nextParams.get("challenge");
      if (urlChallenge) {
        setActiveChallengeId(urlChallenge);
      }
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  // Atalhos de teclado com modificador (WCAG 2.1.4): Alt+N foca o check-in, Alt+/ ou Ctrl/Cmd+K foca a busca do diário.
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable);
      if (isTyping) return;

      const key = event.key.toLowerCase();
      if (event.altKey && !event.ctrlKey && !event.metaKey && key === "n") {
        event.preventDefault();
        switchTab("home");
        setTimeout(() => {
          document.getElementById("checkin-title-input")?.focus();
        }, 40);
      } else if (
        (event.altKey && !event.ctrlKey && !event.metaKey && event.key === "/") ||
        ((event.ctrlKey || event.metaKey) && !event.altKey && key === "k")
      ) {
        event.preventDefault();
        switchTab("progress");
        setTimeout(() => {
          document.querySelector<HTMLInputElement>('input[aria-label="Buscar no diário"]')?.focus();
        }, 60);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [switchTab]);

  const userLastChallengeRef = useRef(user.last_challenge_id);
  userLastChallengeRef.current = user.last_challenge_id;

  const selectActiveChallenge = useCallback(
    (challengeId: string, persist = true) => {
      if (!challengeId) return;
      setActiveChallengeId(challengeId);
      setStoredLastChallengeId(user.id, challengeId);
      if (persist && challengeId !== userLastChallengeRef.current) {
        void updateProfile({ last_challenge_id: challengeId })
          .then(onUserUpdated)
          .catch(() => {});
      }
    },
    [onUserUpdated, user.id],
  );

  const loadChallenges = useCallback(
    async (preferredId?: string) => {
      setLoadingChallenges(true);
      setChallengesError(null);
      try {
        const list = await fetchChallenges();
        setChallenges(list);
        const storedId = getStoredLastChallengeId(user.id);
        const serverLastId = userLastChallengeRef.current;
        const urlParamId = initialChallengeParamRef.current;
        initialChallengeParamRef.current = null;
        setActiveChallengeId((prev) => {
          if (preferredId && list.some((c) => c.id === preferredId)) {
            setStoredLastChallengeId(user.id, preferredId);
            return preferredId;
          }
          if (urlParamId && list.some((c) => c.id === urlParamId)) {
            setStoredLastChallengeId(user.id, urlParamId);
            return urlParamId;
          }
          if (prev && list.some((c) => c.id === prev)) return prev;
          if (serverLastId && list.some((c) => c.id === serverLastId)) {
            setStoredLastChallengeId(user.id, serverLastId);
            return serverLastId;
          }
          if (storedId && list.some((c) => c.id === storedId)) return storedId;
          return list.find((c) => c.is_member)?.id ?? list[0]?.id ?? "";
        });
      } catch (err) {
        setChallengesError(
          err instanceof Error ? err.message : "Não foi possível carregar os desafios.",
        );
      } finally {
        setLoadingChallenges(false);
      }
    },
    [user.id],
  );

  const loadActiveChallengeData = useCallback(async (challengeId: string) => {
    if (!challengeId) return;
    const reqSeq = ++activeReqSeq.current;
    setLoadingDetail(true);
    setDetailError(null);
    setConfirmRestDay(false);
    setRestFeedback(null);
    setQuickSyncMsg(null);
    setFeedMoreError(null);
    setShowModeration(false);
    setShowManage(false);
    setShowWrapped(false);
    try {
      const [chDetail, chFeed] = await Promise.all([
        fetchChallengeDetail(challengeId),
        fetchChallengeFeed(challengeId, { limit: FEED_PAGE_SIZE }),
      ]);
      if (reqSeq !== activeReqSeq.current) return;
      setDetail(chDetail);
      setFeed(chFeed);
      setHasMoreFeed(chFeed.length === FEED_PAGE_SIZE);
    } catch (err) {
      if (reqSeq !== activeReqSeq.current) return;
      setDetailError(
        err instanceof Error ? err.message : "Não foi possível carregar este desafio.",
      );
    } finally {
      if (reqSeq === activeReqSeq.current) {
        setLoadingDetail(false);
      }
    }
  }, []);

  useEffect(() => {
    const pendingInvite = getPendingInvite();
    if (!pendingInvite) {
      void loadChallenges();
      return;
    }

    clearPendingInvite();
    setTab("home");
    void (async () => {
      try {
        const joined = await joinChallenge({ invite_code: pendingInvite });
        setInviteNotice({
          ok: true,
          text: `Desafio "${joined.title}" aberto via link de convite.`,
        });
        await loadChallenges(joined.id);
      } catch (err) {
        setInviteNotice({
          ok: false,
          text:
            err instanceof Error
              ? `Convite ${pendingInvite}: ${err.message}`
              : `Não foi possível abrir o convite ${pendingInvite}.`,
        });
        await loadChallenges();
      }
    })();
  }, [loadChallenges]);

  useEffect(() => {
    if (!lastGain) return;
    const timer = setTimeout(() => setLastGain(null), 2600);
    return () => clearTimeout(timer);
  }, [lastGain]);

  useEffect(() => {
    if (activeChallengeId) {
      void loadActiveChallengeData(activeChallengeId);
    }
  }, [activeChallengeId, loadActiveChallengeData]);

  // Atualiza automaticamente o feed quando a fila offline é esvaziada na reconexão.
  useEffect(() => {
    const onQueueFlushed = () => {
      if (activeChallengeId) {
        void loadActiveChallengeData(activeChallengeId);
        setBadgeRefreshKey((k) => k + 1);
      }
    };
    window.addEventListener(OFFLINE_QUEUE_FLUSHED_EVENT, onQueueFlushed);
    return () => window.removeEventListener(OFFLINE_QUEUE_FLUSHED_EVENT, onQueueFlushed);
  }, [activeChallengeId, loadActiveChallengeData]);

  async function handleConfirmRestDay() {
    if (!activeChallengeId) return;
    setRestFeedback(null);
    setRestingBusy(true);
    try {
      const res = await registerRestDay(activeChallengeId);
      await loadActiveChallengeData(activeChallengeId);
      setRestFeedback({
        ok: true,
        text: `Descanso registrado para ${res.rest_date}. Restam ${res.rest_days_remaining_this_week} nesta semana.`,
      });
    } catch (err) {
      setRestFeedback({
        ok: false,
        text: err instanceof Error ? err.message : "Não foi possível registrar descanso.",
      });
    } finally {
      setConfirmRestDay(false);
      setRestingBusy(false);
    }
  }

  async function handleQuickSync() {
    if (!activeChallengeId) return;
    setQuickSyncing(true);
    setQuickSyncMsg(null);
    try {
      const res = await syncIntegrations({
        simulate: false,
        challenge_id: activeChallengeId,
      });
      await loadActiveChallengeData(activeChallengeId);
      setBadgeRefreshKey((k) => k + 1);
      setQuickSyncMsg({
        ok: true,
        text:
          res.created_count > 0
            ? `${res.created_count} check-in(s) importado(s)!`
            : "Nenhum novo commit ou submissão encontrado. Confira fuso do desafio ou repositórios em Conectar.",
      });
    } catch (err) {
      setQuickSyncMsg({
        ok: false,
        text:
          err instanceof Error
            ? `${err.message} Verifique suas contas na aba Conectar.`
            : "Erro ao sincronizar. Verifique suas contas na aba Conectar.",
      });
    } finally {
      setQuickSyncing(false);
    }
  }

  const handleCopyInvite = useCallback(
    (code: string) => {
      void copyCode(code);
    },
    [copyCode],
  );

  function handleCopyInviteLink(code: string) {
    void copyLink(buildChallengeInviteUrl(code));
  }

  const feedRef = useRef(feed);
  feedRef.current = feed;

  const handleLoadMoreFeed = useCallback(async () => {
    const currentFeed = feedRef.current;
    if (!activeChallengeId || currentFeed.length === 0) return;
    setLoadingMoreFeed(true);
    setFeedMoreError(null);
    try {
      const last = currentFeed[currentFeed.length - 1];
      const older = await fetchChallengeFeed(activeChallengeId, {
        before: last.created_at,
        limit: FEED_PAGE_SIZE,
      });
      setFeed((prev) => [...prev, ...older]);
      setHasMoreFeed(older.length === FEED_PAGE_SIZE);
    } catch (err) {
      setFeedMoreError(
        err instanceof Error ? err.message : "Não foi possível carregar entregas mais antigas.",
      );
    } finally {
      setLoadingMoreFeed(false);
    }
  }, [activeChallengeId]);

  const handleCheckinUpdated = useCallback(
    (updated: CheckIn, opts?: { affectsScore?: boolean }) => {
      setFeed((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
      if (opts?.affectsScore && activeChallengeId) {
        void fetchChallengeDetail(activeChallengeId)
          .then(setDetail)
          .catch(() => {});
      }
    },
    [activeChallengeId],
  );

  const handleCheckinModerated = useCallback(
    (updated: CheckIn) => handleCheckinUpdated(updated, { affectsScore: true }),
    [handleCheckinUpdated],
  );

  const handleCheckinDeleted = useCallback(
    (checkinId: string) => {
      setFeed((prev) => prev.filter((item) => item.id !== checkinId));
      if (activeChallengeId) {
        void loadActiveChallengeData(activeChallengeId);
      }
    },
    [activeChallengeId, loadActiveChallengeData],
  );

  const handleLoadMoreFeedClick = useCallback(() => {
    void handleLoadMoreFeed();
  }, [handleLoadMoreFeed]);

  const handleSeeAllRanking = useCallback(() => {
    switchTab("ranking");
  }, [switchTab]);

  const handleNudge = useCallback(
    async (targetUserId: string, targetName: string) => {
      if (!activeChallengeId) return;
      setNudgeFeedback(null);
      try {
        await nudgeMember(activeChallengeId, targetUserId);
        setNudgeFeedback({
          ok: true,
          text: `Lembrete amigável enviado para ${targetName}!`,
        });
      } catch (err) {
        setNudgeFeedback({
          ok: false,
          text: err instanceof Error ? err.message : "Não foi possível enviar lembrete.",
        });
      }
    },
    [activeChallengeId],
  );

  const handleNudgeMember = useCallback(
    (uid: string, name: string) => {
      void handleNudge(uid, name);
    },
    [handleNudge],
  );

  function handleLogout() {
    clearStoredToken();
    onLogout();
  }

  const activeChallenge = detail?.challenge;
  const activeInviteCode = activeChallenge?.invite_code ?? "";
  const handleCopyActiveInvite = useCallback(() => {
    if (activeInviteCode) handleCopyInvite(activeInviteCode);
  }, [activeInviteCode, handleCopyInvite]);
  const isMember = activeChallenge?.is_member === true;
  const isAdmin =
    activeChallenge?.member_role === "admin" ||
    detail?.leaderboard.some((e) => e.user_id === user.id && e.role === "admin") === true;

  const weekDays = useMemo(() => {
    const tz = activeChallenge?.timezone ?? "America/Sao_Paulo";
    return getChallengeWeekDays(tz);
  }, [activeChallenge?.timezone]);

  const todayIso = weekDays.find((w) => w.isToday)?.iso ?? "";

  const userActiveDates = useMemo(() => {
    const dates = new Set<string>(detail?.user_active_dates_this_week ?? []);
    for (const item of feed) {
      if (item.user_id === user.id && item.status === "valid") {
        dates.add(item.study_date);
      }
    }
    return dates;
  }, [detail?.user_active_dates_this_week, feed, user.id]);

  const userPointsToday = useMemo(() => {
    if (typeof detail?.user_points_today === "number") {
      return detail.user_points_today;
    }
    return feed
      .filter(
        (item) =>
          item.user_id === user.id &&
          item.status === "valid" &&
          item.study_date === todayIso,
      )
      .reduce((sum, item) => sum + item.points_awarded, 0);
  }, [detail?.user_points_today, feed, todayIso, user.id]);

  const userRestSet = useMemo(
    () => new Set(detail?.user_rest_dates ?? []),
    [detail?.user_rest_dates],
  );

  const myLeaderboardIndex = detail?.leaderboard.findIndex((e) => e.user_id === user.id) ?? -1;
  const myLeaderboardEntry =
    myLeaderboardIndex >= 0 ? detail?.leaderboard[myLeaderboardIndex] : undefined;
  const currentStreak = myLeaderboardEntry?.current_streak ?? 0;
  const isCheckinMode = activeChallenge?.scoring_mode === "checkin";
  const dailyCap = Math.max(1, activeChallenge?.daily_points_cap ?? 100);
  const todayProgress = isCheckinMode
    ? userPointsToday > 0
      ? 1
      : 0
    : Math.min(1, userPointsToday / dailyCap);

  const weekSummary = useMemo(
    () => summarizeWeek(weekDays, userActiveDates, userRestSet, todayProgress),
    [weekDays, userActiveDates, userRestSet, todayProgress],
  );

  const sortedLeaderboard = useMemo(
    () => sortLeaderboard(detail?.leaderboard ?? [], leaderboardSort),
    [detail?.leaderboard, leaderboardSort],
  );

  const streakSnapshot: StreakSnapshot | null =
    detail && isMember
      ? { streak: currentStreak, days: weekDays, summary: weekSummary, todayProgress }
      : null;

  const hasLinkedIntegrations = user.integrations.length > 0;
  const noChallenges = !loadingChallenges && !challengesError && challenges.length === 0;
  const receivedNudges = detail?.received_nudges_today ?? [];
  const showMobileFab = isMember && tab !== "home";

  useEffect(() => {
    if (typeof document === "undefined") return;
    if (showMobileFab) {
      document.documentElement.dataset.hasFab = "true";
    } else {
      delete document.documentElement.dataset.hasFab;
    }
    window.dispatchEvent(new Event("brainrats:fab-visibility"));
    return () => {
      delete document.documentElement.dataset.hasFab;
      window.dispatchEvent(new Event("brainrats:fab-visibility"));
    };
  }, [showMobileFab]);

  function renderChallengeGate(): ReactNode | null {
    if (detailError) {
      return (
        <>
          <h1 className="sr-only">BrainRats — Desafio</h1>
          <ErrorState
            message={detailError}
            onRetry={() => void loadActiveChallengeData(activeChallengeId)}
          />
        </>
      );
    }
    if (noChallenges) {
      return (
        <>
          <h1 className="sr-only">BrainRats — Boas-vindas</h1>
          <EmptyState
            icon={Swords}
            title="Você ainda não participa de nenhum desafio"
            action={
              <button
                type="button"
                onClick={() => switchTab("challenges")}
                className="btn btn-primary"
              >
                <Compass className="h-4 w-4" aria-hidden="true" /> Explorar e criar desafios
              </button>
            }
            className="py-12"
          >
            Crie um desafio para o seu grupo ou entre em um com código de convite.
          </EmptyState>
        </>
      );
    }
    if (!detail) {
      return (
        <>
          <h1 className="sr-only">Carregando desafio</h1>
          <ChallengeHeroSkeleton />
        </>
      );
    }
    return null;
  }

  const gate = renderChallengeGate();

  return (
    <AppShell
      tab={tab}
      onNavigate={switchTab}
      user={user}
      onOpenProfile={() => setProfileUsername(user.username)}
      onLogout={handleLogout}
      streak={streakSnapshot}
      busy={loadingDetail || loadingChallenges}
    >
      {inviteNotice && (
        <div className="mb-5">
          <Notice
            tone={inviteNotice.ok ? "success" : "error"}
            onDismiss={() => setInviteNotice(null)}
          >
            {inviteNotice.text}
          </Notice>
        </div>
      )}

      {challengesError && (
        <div className="mb-5">
          <ErrorState message={challengesError} onRetry={() => void loadChallenges()} />
        </div>
      )}

      {tab === "home" && (
        <div>
          {gate ?? (
            detail && (
              <div
                className={`flex flex-col gap-5 transition-opacity lg:gap-6 ${
                  loadingDetail ? "opacity-70" : "opacity-100"
                }`}
              >
                {receivedNudges.length > 0 && !weekSummary.checkedInToday && (
                  <Notice tone="info">
                    <span className="inline-flex items-center gap-1.5">
                      <Bell className="h-4 w-4 shrink-0 text-accent-text" aria-hidden="true" />
                      <strong>{receivedNudges[0].sender_display_name}</strong> te mandou um lembrete
                      hoje para manter sua ofensiva viva!
                    </span>
                  </Notice>
                )}

                <ChallengeHero
                  challenges={challenges}
                  activeChallengeId={activeChallengeId}
                  onChangeChallenge={selectActiveChallenge}
                  detail={detail}
                  days={weekDays}
                  summary={weekSummary}
                  todayProgress={todayProgress}
                  userPointsToday={userPointsToday}
                  streak={currentStreak}
                  lastGain={lastGain}
                  copiedInvite={copiedCode}
                  onCopyInvite={() => handleCopyInvite(detail.challenge.invite_code)}
                  copiedLink={copiedLink}
                  onCopyInviteLink={() => handleCopyInviteLink(detail.challenge.invite_code)}
                  restOpen={confirmRestDay}
                  onToggleRest={() => setConfirmRestDay((prev) => !prev)}
                  hasIntegrations={hasLinkedIntegrations}
                  syncing={quickSyncing}
                  onSync={() => void handleQuickSync()}
                  onConnectIntegrations={() => switchTab("integrations")}
                  rulesOpen={showRules}
                  onToggleRules={() => setShowRules((prev) => !prev)}
                  isAdmin={isAdmin}
                  moderationOpen={showModeration}
                  onToggleModeration={() => setShowModeration((prev) => !prev)}
                  manageOpen={showManage}
                  onToggleManage={() => setShowManage((prev) => !prev)}
                  wrappedOpen={showWrapped}
                  onToggleWrapped={() => setShowWrapped((prev) => !prev)}
                />

                {(confirmRestDay || restFeedback || quickSyncMsg || nudgeFeedback || showRules || showWrapped) && (
                  <div className="flex flex-col gap-3">
                    {confirmRestDay && (
                      <Notice
                        tone="rest"
                        action={
                          <div className="flex shrink-0 flex-wrap gap-2">
                            <button
                              type="button"
                              disabled={restingBusy}
                              onClick={() => void handleConfirmRestDay()}
                              className="btn btn-sm btn-dark"
                            >
                              <Coffee className="h-3.5 w-3.5" aria-hidden="true" />
                              {restingBusy ? "Registrando..." : "Confirmar descanso"}
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmRestDay(false)}
                              className="btn btn-sm btn-secondary"
                            >
                              Cancelar
                            </button>
                          </div>
                        }
                        className="flex-wrap"
                      >
                        Confirmar <strong>dia de descanso</strong> para hoje? O consumo semanal é
                        definitivo e protege sua ofensiva sem somar pontos (restam{" "}
                        <strong className="font-mono">
                          {detail.rest_days_remaining_this_week}
                        </strong>{" "}
                        na semana).
                      </Notice>
                    )}
                    {restFeedback && (
                      <Notice
                        tone={restFeedback.ok ? "rest" : "error"}
                        onDismiss={() => setRestFeedback(null)}
                      >
                        {restFeedback.text}
                      </Notice>
                    )}
                    {quickSyncMsg && (
                      <Notice
                        tone={quickSyncMsg.ok ? "success" : "error"}
                        onDismiss={() => setQuickSyncMsg(null)}
                      >
                        {quickSyncMsg.text}
                      </Notice>
                    )}
                    {nudgeFeedback && (
                      <Notice
                        tone={nudgeFeedback.ok ? "success" : "error"}
                        onDismiss={() => setNudgeFeedback(null)}
                      >
                        {nudgeFeedback.text}
                      </Notice>
                    )}
                    {showRules && (
                      <section aria-label="Regras e pesos" className="card animate-reveal p-4">
                        <RulesPanel detail={detail} />
                      </section>
                    )}
                    {showWrapped && (
                      <ChallengeWrappedModal
                        challengeId={detail.challenge.id}
                        onClose={() => setShowWrapped(false)}
                      />
                    )}
                  </div>
                )}

                {showModeration && isAdmin && (
                  <ModerationPanel
                    challengeId={detail.challenge.id}
                    currentUserId={user.id}
                    scoringMode={detail.challenge.scoring_mode}
                    onClose={() => setShowModeration(false)}
                    onModerated={handleCheckinModerated}
                  />
                )}
                {showManage && isMember && (
                  <ChallengeManageModal
                    detail={detail}
                    currentUserId={user.id}
                    isAdmin={isAdmin}
                    onClose={() => setShowManage(false)}
                    onUpdated={async () => {
                      await loadChallenges(detail.challenge.id);
                      await loadActiveChallengeData(detail.challenge.id);
                    }}
                    onLeftChallenge={async () => {
                      setActiveChallengeId("");
                      setDetail(null);
                      await loadChallenges();
                    }}
                  />
                )}

                {/* Ordem lógica no DOM: Form -> Contexto móvel -> Feed -> Aside (posicionado na col 2 em lg+). */}
                <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_20rem] lg:grid-rows-[auto_1fr] lg:gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
                  <div className="min-w-0 lg:col-start-1 lg:row-start-1">
                    {isMember ? (
                      <CheckinForm
                        challengeId={detail.challenge.id}
                        scoringMode={detail.challenge.scoring_mode}
                        categoryConfigs={detail.category_configs}
                        otherChallengesCount={
                          challenges.filter((c) => c.is_member && c.id !== detail.challenge.id)
                            .length
                        }
                        userPointsToday={userPointsToday}
                        dailyPointsCap={dailyCap}
                        todayCheckedIn={weekSummary.checkedInToday}
                        onPresenceChanged={() => {
                          void fetchChallengeDetail(detail.challenge.id)
                            .then(setDetail)
                            .catch(() => {});
                        }}
                        onCreated={(created) => {
                          setFeed((prev) => [created, ...prev]);
                          if (created.status === "valid" && created.points_awarded > 0) {
                            setLastGain({
                              label: formatPointsLabel(
                                created.points_awarded,
                                detail.challenge.scoring_mode,
                                created.status,
                              ),
                              key: Date.now(),
                            });
                          }
                          if (created.newly_unlocked_badges?.length) {
                            setBadgeRefreshKey((k) => k + 1);
                          }
                          void fetchChallengeDetail(detail.challenge.id)
                            .then(setDetail)
                            .catch(() => {});
                        }}
                      />
                    ) : (
                      <EmptyState icon={Compass} title="Você está vendo um desafio aberto">
                        Para postar check-ins, participe dele em{" "}
                        <button
                          type="button"
                          onClick={() => switchTab("challenges")}
                          className="font-bold text-accent-text underline"
                        >
                          Desafios
                        </button>
                        .
                      </EmptyState>
                    )}
                  </div>

                  <ChallengeMobileContext
                    detail={detail}
                    days={weekDays}
                    summary={weekSummary}
                    todayProgress={todayProgress}
                  />

                  <div className="flex min-w-0 flex-col gap-3 lg:col-start-1 lg:row-start-2">
                    <GroupFeed
                      feed={feed}
                      filter={feedFilter}
                      onFilterChange={setFeedFilter}
                      categoryConfigs={detail.category_configs}
                      currentUserId={user.id}
                      isAdmin={isAdmin}
                      isMember={isMember}
                      scoringMode={detail.challenge.scoring_mode}
                      onUpdated={handleCheckinUpdated}
                      onDeleted={handleCheckinDeleted}
                      hasMore={hasMoreFeed}
                      loadingMore={loadingMoreFeed}
                      onLoadMore={handleLoadMoreFeedClick}
                      onOpenProfile={setProfileUsername}
                    />
                    {feedMoreError && (
                      <Notice tone="error" onDismiss={() => setFeedMoreError(null)}>
                        {feedMoreError}
                      </Notice>
                    )}
                  </div>

                  <aside
                    aria-label="Placar e marcos"
                    className="flex min-w-0 flex-col gap-5 self-start lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:gap-6"
                  >
                    <Scoreboard
                      entries={sortedLeaderboard}
                      sort={leaderboardSort}
                      onSortChange={setLeaderboardSort}
                      currentUserId={user.id}
                      scoringMode={detail.challenge.scoring_mode}
                      limit={HOME_SCOREBOARD_LIMIT}
                      onSeeAll={handleSeeAllRanking}
                      inviteCode={detail.challenge.invite_code}
                      copiedInvite={copiedCode}
                      onCopyInvite={handleCopyActiveInvite}
                      onNudge={isMember ? handleNudgeMember : undefined}
                      onOpenProfile={setProfileUsername}
                    />
                    {isMember && (
                      <Milestones
                        entry={myLeaderboardEntry}
                        refreshKey={badgeRefreshKey}
                      />
                    )}
                  </aside>
                </div>
              </div>
            )
          )}
        </div>
      )}

      {tab === "progress" && <DiaryTab challenges={challenges} />}

      {tab === "ranking" &&
        (gate ??
          (detail && (
            <RankingTab
              detail={detail}
              challenges={challenges}
              activeChallengeId={activeChallengeId}
              onChangeChallenge={selectActiveChallenge}
              sort={leaderboardSort}
              onSortChange={setLeaderboardSort}
              currentUserId={user.id}
              copiedInvite={copiedCode}
              onCopyInvite={() => handleCopyInvite(detail.challenge.invite_code)}
              onOpenProfile={setProfileUsername}
            />
          )))}

      {tab === "challenges" && (
        <ChallengesTab
          challenges={challenges}
          activeChallengeId={activeChallengeId}
          onSelectChallenge={(id) => {
            selectActiveChallenge(id);
            switchTab("home");
          }}
          onRefreshChallenges={async (selectId) => {
            await loadChallenges(selectId);
            if (selectId) {
              setStoredLastChallengeId(user.id, selectId);
              switchTab("home");
            }
          }}
        />
      )}

      {tab === "integrations" && (
        <IntegrationsTab
          user={user}
          challenges={challenges}
          onUserUpdated={onUserUpdated}
          onSynced={async () => {
            if (activeChallengeId) {
              await loadActiveChallengeData(activeChallengeId);
              setBadgeRefreshKey((k) => k + 1);
            }
          }}
          onGoToActive={() => switchTab("home")}
        />
      )}

      {tab === "settings" && (
        <SettingsTab
          user={user}
          onUserUpdated={onUserUpdated}
          onOpenIntegrations={() => switchTab("integrations")}
          onLogout={handleLogout}
        />
      )}

      {isMember && tab !== "home" && (
        <button
          type="button"
          onClick={() => {
            switchTab("home");
            setTimeout(() => document.getElementById("checkin-title-input")?.focus(), 60);
          }}
          aria-label="Registrar novo estudo"
          className="fixed right-4 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-30 inline-flex h-12 w-12 items-center justify-center rounded-full bg-accent text-white shadow-raised transition-transform hover:bg-accent-hover active:scale-95 lg:hidden"
        >
          <Plus className="h-6 w-6" aria-hidden="true" />
        </button>
      )}
      {profileUsername && (
        <UserProfileModal
          username={profileUsername}
          currentUsername={user.username}
          onClose={() => setProfileUsername(null)}
          onEditOwnProfile={() => {
            setProfileUsername(null);
            switchTab("settings");
          }}
        />
      )}
    </AppShell>
  );
}
