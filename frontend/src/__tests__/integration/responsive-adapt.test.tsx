import { act, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";

import { ConsistencyHeatmap } from "@/components/consistency-heatmap";
import { PwaControls } from "@/components/pwa-controls";

beforeEach(() => {
  window.localStorage.clear();
  delete document.documentElement.dataset.hasFab;
});

describe("Responsive & mobile adaptations", () => {
  it("applies scroll-fade-x on ConsistencyHeatmap only when horizontal overflow exists", () => {
    const { container, rerender } = render(
      <ConsistencyHeatmap days={[]} totalActiveDays={0} currentStreak={0} longestStreak={0} />,
    );
    const scroller = container.querySelector(".overflow-x-auto") as HTMLElement;
    expect(scroller).not.toHaveClass("scroll-fade-x");

    Object.defineProperty(scroller, "scrollWidth", { configurable: true, value: 420 });
    Object.defineProperty(scroller, "clientWidth", { configurable: true, value: 280 });
    Object.defineProperty(scroller, "scrollLeft", { configurable: true, value: 0 });
    act(() => {
      window.dispatchEvent(new Event("resize"));
    });
    expect(scroller).toHaveClass("scroll-fade-x");

    Object.defineProperty(scroller, "scrollLeft", { configurable: true, value: 140 });
    act(() => {
      scroller.dispatchEvent(new Event("scroll"));
    });
    expect(scroller).not.toHaveClass("scroll-fade-x");

    rerender(
      <ConsistencyHeatmap days={[]} totalActiveDays={0} currentStreak={0} longestStreak={0} />,
    );
  });

  it("uses right-3 on PWA install banner without FAB and switches to right-20 when FAB is active", () => {
    render(<PwaControls />);
    const installEvent = new Event("beforeinstallprompt");
    Object.assign(installEvent, {
      prompt: async () => {},
      userChoice: Promise.resolve({ outcome: "dismissed", platform: "web" }),
    });
    act(() => {
      window.dispatchEvent(installEvent);
    });

    const banner = screen.getByRole("complementary", { name: "Instalar aplicativo BrainRats" });
    expect(banner).toHaveClass("right-3");
    expect(banner).not.toHaveClass("right-20");

    act(() => {
      document.documentElement.dataset.hasFab = "true";
      window.dispatchEvent(new Event("brainrats:fab-visibility"));
    });
    expect(banner).toHaveClass("right-20");
    expect(banner).not.toHaveClass("right-3");
  });
});
