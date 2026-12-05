"use client";

import { CalendarCheck, ListChecks, Medal } from "lucide-react";
import { useEffect, useState } from "react";

import { BadgeArtwork } from "@/components/badge-artwork";
import { fetchMyBadges, type LeaderboardEntry, type UserBadge } from "@/lib/api";

export function Milestones({
  entry,
  refreshKey = 0,
}: {
  entry: LeaderboardEntry | undefined;
  refreshKey?: number;
}) {
  const [badges, setBadges] = useState<UserBadge[]>([]);
  const [badgesError, setBadgesError] = useState(false);

  useEffect(() => {
    let active = true;
    setBadgesError(false);
    fetchMyBadges()
      .then((list) => {
        if (active) setBadges(list);
      })
      .catch(() => {
        if (active) setBadgesError(true);
      });
    return () => {
      active = false;
    };
  }, [refreshKey]);

  if (!entry) return null;

  return (
    <section aria-labelledby="milestones-title" className="card p-5">
      <h2 id="milestones-title" className="section-title">
        <Medal className="h-5 w-5 text-gold-text" aria-hidden="true" />
        Seus marcos
      </h2>
      <ul className="mt-4 grid grid-cols-2 gap-2.5">
        <li className="well flex items-center gap-2.5 p-2.5">
          <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent/12 text-accent-text">
            <ListChecks className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="min-w-0">
            <span className="block font-score text-xl leading-none text-ink-strong">
              {entry.checkins_count}
            </span>
            <span className="block text-[11px] leading-tight text-ink-2">
              {entry.checkins_count === 1 ? "estudo válido" : "estudos válidos"}
            </span>
          </span>
        </li>
        <li className="well flex items-center gap-2.5 p-2.5">
          <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-card text-ink-2">
            <CalendarCheck className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="min-w-0">
            <span className="block font-score text-xl leading-none text-ink-strong">
              {entry.active_days}
            </span>
            <span className="block text-[11px] leading-tight text-ink-2">
              {entry.active_days === 1 ? "dia ativo" : "dias ativos"}
            </span>
          </span>
        </li>
      </ul>

      {badges.length > 0 && (
        <div className="mt-4 border-t border-lane-soft pt-3.5">
          <p className="eyebrow mb-2">Conquistas desbloqueadas ({badges.length})</p>
          <ul className="flex flex-wrap gap-1.5">
            {badges.map((badge) => (
              <li
                key={badge.badge_key}
                className="well inline-flex items-center gap-1.5 rounded-full py-1 pr-2.5 pl-1.5 text-[11px] font-bold text-ink-strong"
              >
                <BadgeArtwork badgeKey={badge.badge_key} icon={badge.icon} size="sm" />
                <span>{badge.title}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {badgesError && (
        <p className="mt-3 text-xs text-ink-muted">
          Não foi possível carregar suas conquistas agora.
        </p>
      )}
    </section>
  );
}
