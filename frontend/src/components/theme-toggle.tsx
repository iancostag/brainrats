"use client";

import { Moon, Sun } from "lucide-react";

import { useTheme } from "@/lib/theme";

export { useTheme };

export function ThemeToggle({
  tone = "light",
  className = "",
}: {
  tone?: "light" | "dark";
  className?: string;
}) {
  const { theme, toggle } = useTheme();
  const isDark = theme === "dark";

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={isDark ? "Mudar para modo claro" : "Mudar para modo escuro"}
      aria-pressed={isDark}
      title={isDark ? "Modo claro" : "Modo escuro"}
      className={`inline-flex h-11 w-11 items-center justify-center rounded-xl transition-colors ${
        tone === "dark"
          ? "border border-white/15 bg-white/5 text-slate-200 hover:bg-white/10 hover:text-white"
          : "border border-lane bg-card text-ink-2 hover:border-lane-strong hover:text-ink-strong"
      } ${className}`}
    >
      {isDark ? (
        <Sun className="h-4 w-4 text-gold" aria-hidden="true" />
      ) : (
        <Moon className="h-4 w-4" aria-hidden="true" />
      )}
    </button>
  );
}
