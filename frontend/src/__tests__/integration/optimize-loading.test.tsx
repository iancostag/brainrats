import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { CheckinCard } from "@/components/checkin-card";
import { DesktopMascot } from "@/components/desktop-mascot";
import { DiaryTab } from "@/components/diary-tab";
import { SmartMarkdownContent } from "@/components/markdown-preview";
import * as api from "@/lib/api";
import { checkinFixture } from "@/test/factories";

vi.mock("@/lib/api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/api")>();
  return {
    ...actual,
    fetchDiary: vi.fn(),
    fetchDiaryHeatmap: vi.fn(),
    fetchDiaryBooks: vi.fn(),
    fetchDiaryReviews: vi.fn(),
    fetchWeeklyRecap: vi.fn(),
    toggleReaction: vi.fn(),
  };
});

beforeEach(() => {
  vi.resetAllMocks();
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

describe("Loading & asset optimizations", () => {
  it("defers books requests in DiaryTab until the book shelf toggle is opened", async () => {
    const user = userEvent.setup();
    render(<DiaryTab challenges={[]} />);

    await screen.findByText("Nenhum estudo encontrado");
    expect(api.fetchDiaryReviews).toHaveBeenCalledOnce();
    expect(api.fetchWeeklyRecap).toHaveBeenCalledOnce();
    expect(api.fetchDiaryHeatmap).toHaveBeenCalledOnce();
    expect(api.fetchDiaryBooks).not.toHaveBeenCalled();

    const booksToggle = screen.getByRole("button", { name: /^Estante de livros$/i });
    await user.click(booksToggle);
    await waitFor(() => {
      expect(api.fetchDiaryBooks).toHaveBeenCalledOnce();
    });

    // Toggling off and back on does not re-fetch already loaded books panel
    await user.click(booksToggle);
    await user.click(booksToggle);
    expect(api.fetchDiaryBooks).toHaveBeenCalledOnce();
  });

  it("only mounts mascot.png on desktop viewports (lg+)", () => {
    const mockMatchMedia = (matches: boolean) =>
      vi.fn().mockImplementation((query: string) => ({
        matches,
        media: query,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      }));

    window.matchMedia = mockMatchMedia(false);
    const { container, unmount } = render(<DesktopMascot width={176} height={116} />);
    expect(container.querySelector('img[src="/mascot.png"]')).toBeNull();
    unmount();

    window.matchMedia = mockMatchMedia(true);
    const desktop = render(<DesktopMascot width={176} height={116} />);
    expect(desktop.container.querySelector('img[src="/mascot.png"]')).toBeInTheDocument();
  });

  it("renders plain-text notes immediately and lazy-loads Markdown only when syntax exists", async () => {
    render(<SmartMarkdownContent content="Revisão simples de grafos" />);
    expect(screen.getByText("Revisão simples de grafos")).toBeVisible();

    render(<SmartMarkdownContent content="Veja [docs](https://example.com) para detalhes" />);
    const link = await screen.findByRole("link", { name: "docs" });
    expect(link).toHaveAttribute("href", "https://example.com/");
  });

  it("does not trigger challenge detail score refresh on reaction toggles", async () => {
    const user = userEvent.setup();
    const item = checkinFixture({ id: "chk-react" });
    vi.mocked(api.toggleReaction).mockResolvedValueOnce({
      ...item,
      reactions: { fire: 1 },
      user_reactions: ["fire"],
    });
    const onUpdated = vi.fn();

    render(
      <CheckinCard
        checkin={item}
        currentUserId="other-user"
        isChallengeAdmin={false}
        isMember
        scoringMode="points"
        onUpdated={onUpdated}
      />,
    );

    await user.click(screen.getByRole("button", { name: /Reagir com Fogo/i }));

    await waitFor(() => expect(onUpdated).toHaveBeenCalledTimes(2));
    for (const [, opts] of onUpdated.mock.calls) {
      expect(opts?.affectsScore).not.toBe(true);
    }
  });
});
