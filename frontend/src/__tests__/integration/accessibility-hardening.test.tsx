import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { CheckinCard } from "@/components/checkin-card";
import { Dashboard } from "@/components/dashboard";
import { DiaryTab } from "@/components/diary-tab";
import { LoginView } from "@/components/login-view";
import { ModerationPanel } from "@/components/moderation-panel";
import * as api from "@/lib/api";
import {
  categoryConfigFixture,
  checkinFixture,
  leaderboardFixture,
  userFixture,
} from "@/test/factories";

vi.mock("@/lib/api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/api")>();
  return {
    ...actual,
    fetchAuthProviders: vi.fn(),
    fetchChallengeReports: vi.fn(),
    fetchChallenges: vi.fn(),
    fetchChallengeDetail: vi.fn(),
    fetchChallengeFeed: vi.fn(),
    fetchMyBadges: vi.fn(),
    fetchDiary: vi.fn(),
    fetchDiaryHeatmap: vi.fn(),
    fetchDiaryBooks: vi.fn(),
    fetchDiaryReviews: vi.fn(),
    fetchWeeklyRecap: vi.fn(),
  };
});

beforeEach(() => {
  vi.resetAllMocks();
  window.scrollTo = vi.fn();
  window.history.replaceState({}, "", "/");
  vi.mocked(api.fetchAuthProviders).mockResolvedValue({
    github_oauth_enabled: false,
    password_auth_enabled: true,
    dev_login_enabled: false,
  });
  vi.mocked(api.fetchChallengeReports).mockResolvedValue([]);
  vi.mocked(api.fetchMyBadges).mockResolvedValue([]);
  vi.mocked(api.fetchDiary).mockResolvedValue({
    total_entries: 0,
    total_points: 0,
    by_category: {},
    items: [],
    has_more: false,
    next_cursor: null,
  });
  vi.mocked(api.fetchDiaryHeatmap).mockResolvedValue({
    days: [],
    total_active_days: 0,
    current_global_streak: 0,
    longest_global_streak: 0,
  });
  vi.mocked(api.fetchDiaryBooks).mockResolvedValue([]);
  vi.mocked(api.fetchDiaryReviews).mockResolvedValue([]);
  vi.mocked(api.fetchWeeklyRecap).mockResolvedValue({
    start_date: "2026-11-16",
    end_date: "2026-11-22",
    total_studies: 0,
    by_category: {},
    markdown: "",
  });
});

describe("Accessibility & WCAG 2.1.4 hardening", () => {
  it("toggles aria-pressed and accessible label on CheckinCard image zoom button", async () => {
    const user = userEvent.setup();
    render(
      <CheckinCard
        checkin={checkinFixture({
          title: "Diagrama",
          image_url: "https://example.com/diagram.png",
        })}
        currentUserId="user-1"
        isChallengeAdmin={false}
        isMember
        scoringMode="points"
        onUpdated={vi.fn()}
      />,
    );

    const zoomBtn = screen.getByRole("button", { name: "Ampliar evidência visual de Diagrama" });
    expect(zoomBtn).toHaveAttribute("aria-pressed", "false");

    await user.click(zoomBtn);
    const collapseBtn = screen.getByRole("button", {
      name: "Reduzir evidência visual de Diagrama",
    });
    expect(collapseBtn).toHaveAttribute("aria-pressed", "true");
  });

  it("supports roving tabindex and arrow/Home/End navigation in LoginView tablist", async () => {
    const user = userEvent.setup();
    render(<LoginView onSuccess={vi.fn()} />);

    const loginTab = screen.getByRole("tab", { name: "Entrar" });
    const registerTab = screen.getByRole("tab", { name: "Criar conta" });
    expect(loginTab).toHaveAttribute("tabindex", "0");
    expect(registerTab).toHaveAttribute("tabindex", "-1");

    loginTab.focus();
    await user.keyboard("{ArrowRight}");
    expect(registerTab).toHaveAttribute("aria-selected", "true");
    expect(registerTab).toHaveAttribute("tabindex", "0");
    expect(loginTab).toHaveAttribute("tabindex", "-1");
    expect(registerTab).toHaveFocus();

    await user.keyboard("{Home}");
    expect(loginTab).toHaveAttribute("aria-selected", "true");
    expect(loginTab).toHaveFocus();
  });

  it("exposes accessible aria-expanded toggles for DiaryTab collapsible panels", async () => {
    const user = userEvent.setup();
    render(<DiaryTab challenges={[]} />);

    const booksBtn = await screen.findByRole("button", { name: /^Estante de livros$/i });

    expect(booksBtn).toHaveAttribute("aria-expanded", "false");
    expect(booksBtn).toHaveAttribute("aria-controls", "diary-books-panel");

    await user.click(booksBtn);
    expect(booksBtn).toHaveAttribute("aria-expanded", "true");
    expect(await screen.findByRole("region", { name: "Estante de livros" })).toBeInTheDocument();
  });

  it("exposes a labelled group for ModerationPanel status filters", async () => {
    render(
      <ModerationPanel
        challengeId="challenge-1"
        currentUserId="user-1"
        scoringMode="points"
        onClose={vi.fn()}
        onModerated={vi.fn()}
      />,
    );

    const group = await screen.findByRole("group", { name: "Filtrar denúncias" });
    expect(group).toBeVisible();
  });

  it("ignores bare single-key n and / shortcuts and requires Alt+N or Ctrl+K", async () => {
    const user = userEvent.setup();
    const challenge = {
      id: "challenge-1",
      slug: "desafio-teste",
      title: "Desafio Teste",
      description: null,
      visibility: "private" as const,
      invite_code: "CODE1234",
      scoring_mode: "points" as const,
      timezone: "America/Sao_Paulo",
      start_date: "2026-11-01",
      end_date: null,
      rest_days_per_week: 1,
      daily_points_cap: 100,
      is_member: true,
      member_role: "member" as const,
      members_count: 1,
      created_at: "2026-11-01T00:00:00Z",
    };

    vi.mocked(api.fetchChallenges).mockResolvedValue([challenge]);
    vi.mocked(api.fetchChallengeDetail).mockResolvedValue({
      challenge,
      category_configs: [categoryConfigFixture("project")],
      leaderboard: [leaderboardFixture()],
      user_rest_dates: [],
      rest_days_remaining_this_week: 1,
    });
    vi.mocked(api.fetchChallengeFeed).mockResolvedValue([]);

    render(<Dashboard user={userFixture()} onUserUpdated={vi.fn()} onLogout={vi.fn()} />);

    const titleInput = await screen.findByLabelText("Título da tarefa");
    expect(titleInput).not.toHaveFocus();

    // Bare "/" and "n" must not hijack navigation or focus
    await user.keyboard("/");
    expect(screen.queryByLabelText("Buscar no diário")).not.toBeInTheDocument();
    await user.keyboard("n");
    expect(titleInput).not.toHaveFocus();

    // Ctrl+K opens Diary and focuses search
    await user.keyboard("{Control>}k{/Control}");
    await waitFor(() =>
      expect(screen.getByRole("searchbox", { name: "Buscar no diário" })).toHaveFocus(),
    );

    // Move focus away from the input before triggering Alt+N
    (document.activeElement as HTMLElement | null)?.blur();
    await user.keyboard("{Alt>}n{/Alt}");
    await waitFor(() => expect(screen.getByLabelText("Título da tarefa")).toHaveFocus());
  });
});
