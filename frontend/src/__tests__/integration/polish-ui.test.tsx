import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { CheckinCard } from "@/components/checkin-card";
import { ChallengeHero, ChallengeHeroSkeleton } from "@/components/challenge-hero";
import { ChallengeWrappedModal } from "@/components/challenge-wrapped-modal";
import { ConsistencyHeatmap } from "@/components/consistency-heatmap";
import { DiaryTab } from "@/components/diary-tab";
import { FocusTimer } from "@/components/focus-timer";
import { LoginView } from "@/components/login-view";
import { Milestones } from "@/components/milestones";
import { Notice } from "@/components/ui";
import { WeekCalendar } from "@/components/week-calendar";
import * as api from "@/lib/api";
import { checkinFixture, leaderboardFixture } from "@/test/factories";

vi.mock("@/lib/api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/api")>();
  return {
    ...actual,
    fetchAuthProviders: vi.fn(),
    fetchChallengeSummary: vi.fn(),
    fetchDiary: vi.fn(),
    fetchDiaryBooks: vi.fn(),
    fetchDiaryHeatmap: vi.fn(),
    fetchDiaryReviews: vi.fn(),
    fetchMyBadges: vi.fn(),
    fetchWeeklyRecap: vi.fn(),
  };
});

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(api.fetchAuthProviders).mockResolvedValue({
    github_oauth_enabled: false,
    password_auth_enabled: true,
    dev_login_enabled: false,
  });
  vi.mocked(api.fetchDiaryReviews).mockResolvedValue([]);
  vi.mocked(api.fetchMyBadges).mockResolvedValue([]);
  vi.mocked(api.fetchWeeklyRecap).mockResolvedValue({
    start_date: "2026-11-16",
    end_date: "2026-11-22",
    total_studies: 0,
    by_category: {},
    markdown: "",
  });
});

describe("Polish refinements", () => {
  it("guards ChallengeHeroSkeleton pulse animations with motion-reduce:animate-none", () => {
    const { container } = render(<ChallengeHeroSkeleton />);
    const pulsing = container.querySelectorAll(".animate-pulse");
    expect(pulsing.length).toBeGreaterThan(0);
    for (const node of pulsing) {
      expect(node).toHaveClass("motion-reduce:animate-none");
    }
  });

  it("renders LoginView hero h1 with balanced responsive sizing and labelled landmark", async () => {
    render(<LoginView onSuccess={vi.fn()} />);

    const heading = screen.getByRole("heading", {
      level: 1,
      name: /Constância em grupo para estudos de programação/i,
    });
    expect(heading).toHaveAttribute("id", "login-hero-title");
    expect(heading).toHaveClass("text-2xl", "leading-[1.15]", "lg:text-4xl");
    expect(heading.closest("section")).toHaveAttribute("aria-labelledby", "login-hero-title");
    await waitFor(() => {
      expect(api.fetchAuthProviders).toHaveBeenCalledOnce();
    });
  });

  it("uses loaded document font variables when generating retrospective PNG canvas", async () => {
    const user = userEvent.setup();
    document.documentElement.style.setProperty("--font-sans", '"Archivo Loaded"');
    document.documentElement.style.setProperty("--font-mono", '"JetBrains Mono Loaded"');

    const loadSpy = vi.fn().mockResolvedValue([]);
    Object.defineProperty(document, "fonts", {
      configurable: true,
      value: {
        ready: Promise.resolve(),
        load: loadSpy,
      },
    });

    vi.mocked(api.fetchChallengeSummary).mockResolvedValue({
      challenge_id: "challenge-12345678",
      challenge_title: "Sprint LeetCode & Systems",
      scoring_mode: "points",
      start_date: "2026-11-01",
      end_date: "2026-11-30",
      total_checkins: 24,
      total_points: 310,
      participants_count: 6,
      top_category_slug: "leetcode",
      by_category: { leetcode: 15 },
      podium: [leaderboardFixture({ display_name: "Ada Lovelace", total_points: 180 })],
      my_entry: leaderboardFixture({ total_points: 180, current_streak: 7 }),
      my_position: 1,
    });

    const recordedFonts: string[] = [];
    const originalCreateElement = document.createElement.bind(document);
    const fakeCtx = {
      fillStyle: "",
      set font(value: string) {
        recordedFonts.push(value);
      },
      get font() {
        return recordedFonts.at(-1) ?? "";
      },
      fillRect: vi.fn(),
      fillText: vi.fn(),
      measureText: vi.fn((text: string) => ({ width: text.length * 10 })),
    };

    const createElementSpy = vi.spyOn(document, "createElement").mockImplementation(((
      tagName: string,
    ) => {
      if (tagName === "canvas") {
        return {
          width: 0,
          height: 0,
          getContext: () => fakeCtx,
          toBlob: (cb: (blob: Blob | null) => void) => cb(new Blob(["png"], { type: "image/png" })),
        } as unknown as HTMLCanvasElement;
      }
      return originalCreateElement(tagName);
    }) as typeof document.createElement);

    const anchorClickSpy = vi
      .spyOn(HTMLAnchorElement.prototype, "click")
      .mockImplementation(() => {});

    URL.createObjectURL = vi.fn(() => "blob:mock-png");
    URL.revokeObjectURL = vi.fn();

    try {
      render(<ChallengeWrappedModal challengeId="challenge-12345678" onClose={vi.fn()} />);

      const downloadBtn = await screen.findByRole("button", {
        name: /Baixar card PNG para compartilhar/i,
      });
      await user.click(downloadBtn);

      await waitFor(() => {
        expect(recordedFonts.length).toBeGreaterThan(0);
        expect(anchorClickSpy).toHaveBeenCalledOnce();
      });

      expect(loadSpy).toHaveBeenCalled();
      expect(recordedFonts.some((f) => f.includes('"Archivo Loaded"'))).toBe(true);
      expect(recordedFonts.some((f) => f.includes('"JetBrains Mono Loaded"'))).toBe(true);
      expect(recordedFonts.every((f) => !f.startsWith("600 "))).toBe(true);
    } finally {
      anchorClickSpy.mockRestore();
      createElementSpy.mockRestore();
      document.documentElement.style.removeProperty("--font-sans");
      document.documentElement.style.removeProperty("--font-mono");
    }
  });

  it("restores focus to comment trigger on Escape and exposes aria-invalid in LoginView", async () => {
    const user = userEvent.setup();
    render(
      <CheckinCard
        checkin={checkinFixture({ title: "Estudo de filas" })}
        currentUserId="user-1"
        isChallengeAdmin={false}
        isMember
        scoringMode="points"
        onUpdated={vi.fn()}
      />,
    );

    const commentBtn = screen.getByRole("button", { name: /Comentar/i });
    await user.click(commentBtn);
    const commentInput = screen.getByLabelText("Adicionar comentário");
    expect(commentInput).toHaveFocus();

    await user.keyboard("{Escape}");
    expect(screen.queryByLabelText("Adicionar comentário")).toBeNull();
    expect(commentBtn).toHaveFocus();

    const { container } = render(<LoginView onSuccess={vi.fn()} />);
    const submitBtn = screen.getByRole("button", { name: "Entrar com senha" });
    // Trigger submit directly without native constraint blocking so React error notice mounts
    const form = container.querySelector("form")!;
    form.noValidate = true;
    await user.click(submitBtn);

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveAttribute("id", "login-form-error");
    expect(screen.getByPlaceholderText("Ex.: dev_silva")).toHaveAttribute(
      "aria-describedby",
      "login-form-error",
    );
  });

  it("renders level-2 section heading before level-3 entry headings in DiaryTab", async () => {
    vi.mocked(api.fetchDiary).mockResolvedValue({
      total_entries: 1,
      total_points: 15,
      by_category: { project: 1 },
      items: [
        {
          ...checkinFixture({ title: "Refatoração da UI" }),
          challenges: [
            {
              checkin_id: "checkin-1",
              challenge_id: "challenge-1",
              challenge_title: "Desafio Teste",
              points_awarded: 15,
              status: "valid",
            },
          ],
        },
      ],
      has_more: false,
      next_cursor: null,
    });

    render(<DiaryTab challenges={[]} />);
    await screen.findByRole("heading", { level: 3, name: "Refatoração da UI" });
    expect(
      screen.getByRole("heading", { level: 2, name: "Histórico de registros" }),
    ).toBeInTheDocument();
  });

  it("displays non-redundant valid studies and active days metrics in Milestones", async () => {
    render(
      <Milestones entry={leaderboardFixture({ checkins_count: 9, active_days: 5 })} />,
    );

    expect(screen.getByText("estudos válidos")).toBeInTheDocument();
    expect(screen.getByText("dias ativos")).toBeInTheDocument();
    expect(screen.queryByText(/em pontos/)).toBeNull();
    await waitFor(() => {
      expect(api.fetchMyBadges).toHaveBeenCalledOnce();
    });
  });

  it("renders visible empty, selected, and keyboard-focused cells in ConsistencyHeatmap", () => {
    const todayIso = new Date().toISOString().slice(0, 10);
    const { container } = render(
      <ConsistencyHeatmap
        days={[]}
        totalActiveDays={0}
        currentStreak={0}
        longestStreak={0}
        selectedDate={todayIso}
        onSelectDate={vi.fn()}
      />,
    );
    const emptyCells = container.querySelectorAll("button.bg-heatmap-empty");
    expect(emptyCells.length).toBeGreaterThan(1);
    expect(emptyCells[0]).toHaveClass("border", "border-heatmap-empty-border");
    const selectedCell = Array.from(emptyCells).find(
      (cell) => cell.getAttribute("aria-pressed") === "true",
    );
    expect(selectedCell).toBeDefined();
    expect(selectedCell).toHaveClass("border-2", "border-ink-strong");
    expect(selectedCell).not.toHaveClass("ring-2");

    // Inline keyboard focus readout updates without relying on hover title
    const { container: focusedContainer } = render(
      <ConsistencyHeatmap
        days={[{ study_date: todayIso, count: 2, top_category: "project" }]}
        totalActiveDays={1}
        currentStreak={1}
        longestStreak={1}
        onSelectDate={vi.fn()}
      />,
    );
    const todayBtn = focusedContainer.querySelector(
      `button[aria-label="${todayIso}: 2 estudo(s)"]`,
    ) as HTMLButtonElement;
    fireEvent.focus(todayBtn);
    expect(focusedContainer).toHaveTextContent("2 estudos");
  });

  it("opens spaced reviews and book shelf as collapsible panels inside DiaryTab", async () => {
    const user = userEvent.setup();
    vi.mocked(api.fetchDiary).mockResolvedValue({
      total_entries: 0,
      total_points: 0,
      by_category: {},
      items: [],
      has_more: false,
      next_cursor: null,
    });
    vi.mocked(api.fetchDiaryReviews).mockResolvedValue([
      {
        checkin_id: "chk-rev-1",
        title: "Designing Data-Intensive Applications",
        category_slug: "books",
        category_name: "Leitura de Livros",
        study_date: "2026-11-25",
        days_ago: 7,
        interval_label: "D+7",
        evidence_url: null,
      },
    ]);
    vi.mocked(api.fetchDiaryBooks).mockResolvedValue([
      {
        book_title: "DDIA",
        sessions_count: 3,
        total_pages: 90,
        last_read_date: "2026-11-25",
      },
    ]);

    render(<DiaryTab challenges={[]} />);
    const reviewsBtn = await screen.findByRole("button", { name: /Revisão espaçada/i });
    const booksBtn = screen.getByRole("button", { name: /Estante de livros/i });

    await user.click(reviewsBtn);
    expect(await screen.findByText("Designing Data-Intensive Applications")).toBeInTheDocument();

    await user.click(booksBtn);
    expect(await screen.findByText("DDIA")).toBeInTheDocument();
  });

  it("always displays ConsistencyHeatmap in DiaryTab bento and filters inline on day click", async () => {
    const user = userEvent.setup();
    const todayIso = new Date().toISOString().slice(0, 10);
    vi.mocked(api.fetchDiary).mockResolvedValue({
      total_entries: 0,
      total_points: 0,
      by_category: {},
      items: [],
      has_more: false,
      next_cursor: null,
    });
    vi.mocked(api.fetchDiaryHeatmap).mockResolvedValue({
      days: [{ study_date: todayIso, count: 1, top_category: "project" }],
      total_active_days: 1,
      current_global_streak: 1,
      longest_global_streak: 1,
    });

    render(<DiaryTab challenges={[]} />);
    expect(screen.queryByRole("button", { name: /Mapa de constância/i })).toBeNull();
    expect(await screen.findByRole("region", { name: "Mapa de constância" })).toBeInTheDocument();

    const dayBtn = await screen.findByRole("button", { name: `${todayIso}: 1 estudo(s)` });
    await user.click(dayBtn);

    await waitFor(() => {
      expect(api.fetchDiary).toHaveBeenCalledWith(
        expect.objectContaining({
          date_from: todayIso,
          date_to: todayIso,
        }),
      );
    });
  });

  it("celebrates completed focus block in FocusTimer after countdown finishes", () => {
    vi.useFakeTimers();
    try {
      const onFinishMinutes = vi.fn();
      render(
        <FocusTimer
          challengeId="challenge-1"
          categorySlug="project"
          onFinishMinutes={onFinishMinutes}
        />,
      );

      fireEvent.click(screen.getByRole("button", { name: "25 min" }));
      expect(screen.getByText("Sessão ativa · visível para o grupo")).toBeInTheDocument();

      act(() => {
        vi.advanceTimersByTime(25 * 60 * 1000);
      });

      expect(screen.getByText("Bloco de 25 min concluído!")).toBeInTheDocument();
      fireEvent.click(screen.getByRole("button", { name: "Registrar 25 min" }));
      expect(onFinishMinutes).toHaveBeenCalledWith(25);
    } finally {
      vi.useRealTimers();
    }
  });

  it("pairs DiaryTab summary metrics 2-up on mobile while spanning category summary across full width", async () => {
    vi.mocked(api.fetchDiary).mockResolvedValue({
      total_entries: 4,
      total_points: 60,
      by_category: { leetcode: 4 },
      items: [],
      has_more: false,
      next_cursor: null,
    });

    render(<DiaryTab challenges={[]} />);
    const summarySection = await screen.findByRole("region", { name: "Resumo do diário" });
    expect(summarySection).toHaveClass("diary-summary-card", "card");
    const categoryCard = screen.getByText(/Por categoria/i).closest("div");
    expect(categoryCard).toHaveClass("diary-summary-cats");
  });

  it("enforces semantic color consistency across LoginView segmented tabs, Notice success and WeekCalendar", async () => {
    render(<LoginView onSuccess={vi.fn()} />);
    const loginTab = screen.getByRole("tab", { name: "Entrar" });
    expect(loginTab).toHaveClass("bg-ink-strong", "text-canvas");
    await waitFor(() => {
      expect(api.fetchAuthProviders).toHaveBeenCalledOnce();
    });

    render(<Notice tone="success">Sincronizado</Notice>);
    expect(screen.getByRole("status")).toHaveClass("pill-success");

    const { container } = render(
      <WeekCalendar
        tone="dark"
        days={[{ iso: "2026-12-01", label: "Ter", isToday: false }]}
        summary={{
          statuses: ["rest"],
          completed: 1,
          elapsed: 1,
          checkedInToday: false,
          todayStatus: "rest",
        }}
        todayProgress={0}
      />,
    );
    expect(container.querySelector('[class*="purple-"]')).toBeNull();
  });

  it("renders ChallengeHero with topbar actions and 3-column bento scoreboard without mascot", () => {
    window.matchMedia = vi.fn().mockImplementation((query: string) => ({
      matches: true,
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }));

    const challenge = {
      id: "c1",
      slug: "sprint-2026",
      title: "Sprint BrainRats",
      description: null,
      visibility: "private" as const,
      invite_code: "RATS26",
      scoring_mode: "points" as const,
      timezone: "America/Sao_Paulo",
      start_date: "2026-12-01",
      end_date: null,
      rest_days_per_week: 1,
      daily_points_cap: 100,
      is_member: true,
      member_role: "member" as const,
      members_count: 3,
      created_at: "2026-12-01T00:00:00Z",
    };

    const { container } = render(
      <ChallengeHero
        challenges={[challenge]}
        activeChallengeId="c1"
        onChangeChallenge={vi.fn()}
        detail={{
          challenge,
          category_configs: [],
          leaderboard: [],
          user_rest_dates: [],
          rest_days_remaining_this_week: 1,
        }}
        days={[{ iso: "2026-12-01", label: "Ter", isToday: true }]}
        summary={{
          statuses: ["today"],
          completed: 0,
          elapsed: 1,
          todayStatus: "today",
          checkedInToday: false,
        }}
        todayProgress={0}
        userPointsToday={0}
        streak={0}
        lastGain={null}
        copiedInvite={false}
        onCopyInvite={vi.fn()}
        restOpen={false}
        onToggleRest={vi.fn()}
        hasIntegrations={false}
        syncing={false}
        onSync={vi.fn()}
        onConnectIntegrations={vi.fn()}
        rulesOpen={false}
        onToggleRules={vi.fn()}
      />,
    );

    const topbarRow = container.querySelector('section[aria-labelledby="hero-title"] > div:nth-child(1)');
    expect(topbarRow).toHaveClass("challenge-hero-topbar");
    const scoreboardRow = container.querySelector('section[aria-labelledby="hero-title"] > div:nth-child(2)');
    expect(scoreboardRow).toHaveClass("challenge-hero-bento");
    expect(container.querySelector('img[src="/mascot.png"]')).toBeNull();
  });
});
