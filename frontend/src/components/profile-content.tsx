"use client";

import { Award, Flame, ListChecks } from "lucide-react";

import { BadgeArtwork } from "@/components/badge-artwork";
import { ConsistencyHeatmap } from "@/components/consistency-heatmap";
import { CategoryIcon } from "@/components/lane-badge";
import { Avatar } from "@/components/ui";
import type { PublicProfile } from "@/lib/api";
import { CATEGORY_LIST } from "@/lib/categories";

interface ProfileContentProps {
  profile: PublicProfile;
  headingLevel?: "h1" | "h2";
}

/** Conteúdo compartilhado entre a página pública de perfil e o modal de colega. */
export function ProfileContent({ profile, headingLevel = "h2" }: ProfileContentProps) {
  const Heading = headingLevel;
  const SectionHeading = headingLevel === "h1" ? "h2" : "h3";

  return (
    <>
      <section className="card flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div className="flex min-w-0 items-center gap-4">
          <Avatar name={profile.display_name} src={profile.avatar_url} size="lg" />
          <div className="min-w-0">
            <Heading className="truncate text-xl font-extrabold text-ink-strong sm:text-2xl">
              {profile.display_name}
            </Heading>
            <p className="truncate font-mono text-xs text-ink-muted">@{profile.username}</p>
            {profile.bio && (
              <p className="mt-1.5 break-words text-sm leading-relaxed text-ink-3">
                {profile.bio}
              </p>
            )}
          </div>
        </div>

        <div className="flex shrink-0 gap-2.5">
          <div className="well px-3.5 py-2 text-center">
            <span className="flex items-center justify-center gap-1 font-score text-xl text-ink-strong sm:text-2xl">
              <Flame className="h-4 w-4 text-accent-text" aria-hidden="true" />
              {profile.current_streak}d
            </span>
            <span className="text-[11px] text-ink-2">ofensiva</span>
          </div>
          <div className="well px-3.5 py-2 text-center">
            <span className="flex items-center justify-center gap-1 font-score text-xl text-ink-strong sm:text-2xl">
              <ListChecks className="h-4 w-4 text-success-text" aria-hidden="true" />
              {profile.total_studies}
            </span>
            <span className="text-[11px] text-ink-2">estudos</span>
          </div>
        </div>
      </section>

      <ConsistencyHeatmap
        days={profile.heatmap}
        totalActiveDays={profile.total_active_days}
        currentStreak={profile.current_streak}
        longestStreak={profile.longest_streak}
        weeks={16}
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <section className="card p-4 sm:p-5">
          <SectionHeading className="section-title mb-3 text-sm">Por categoria</SectionHeading>
          <ul className="space-y-2 text-sm">
            {CATEGORY_LIST.map((cat) => {
              const count = profile.by_category[cat.slug] ?? 0;
              return (
                <li key={cat.slug} className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 text-ink-3">
                    <CategoryIcon slug={cat.slug} />
                    {cat.label}
                  </span>
                  <span className="font-score text-base text-ink-strong">{count}</span>
                </li>
              );
            })}
          </ul>
        </section>

        <section className="card p-4 sm:p-5">
          <SectionHeading className="section-title mb-3 text-sm">
            <Award className="h-4 w-4 text-accent-text" aria-hidden="true" />
            Conquistas ({profile.badges.length})
          </SectionHeading>
          {profile.badges.length === 0 ? (
            <p className="text-xs text-ink-2">Nenhuma conquista desbloqueada ainda.</p>
          ) : (
            <ul className="flex flex-wrap gap-2">
              {profile.badges.map((badge) => (
                <li
                  key={badge.badge_key}
                  className="well inline-flex items-center gap-2 rounded-xl px-2.5 py-1.5 text-xs text-ink-strong"
                >
                  <BadgeArtwork badgeKey={badge.badge_key} icon={badge.icon} size="sm" />
                  <span className="min-w-0">
                    <span className="block font-bold">{badge.title}</span>
                    <span className="block text-[11px] text-ink-2">{badge.description}</span>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}
