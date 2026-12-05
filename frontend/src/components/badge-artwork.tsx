"use client";

import {
  Award,
  BookOpen,
  CalendarCheck,
  Code2,
  Flame,
  Layers,
  Moon,
  Sparkles,
  Trophy,
  type LucideIcon,
} from "lucide-react";
import { useEffect, useState } from "react";

export const BADGE_ICONS: Record<string, LucideIcon> = {
  sparkles: Sparkles,
  flame: Flame,
  trophy: Trophy,
  layers: Layers,
  code: Code2,
  book: BookOpen,
  moon: Moon,
  calendar: CalendarCheck,
  medal: Award,
};

export const BADGE_META: Record<string, { title: string; icon: string }> = {
  first_checkin: { title: "Primeiro passo", icon: "sparkles" },
  streak_7: { title: "7 dias seguidos", icon: "flame" },
  streak_30: { title: "30 dias seguidos", icon: "trophy" },
  week_warrior: { title: "Semana completa", icon: "calendar" },
  polymath_week: { title: "Semana polímata", icon: "layers" },
  first_hard_lc: { title: "Hard vencido", icon: "code" },
  bookworm_100p: { title: "Leitor de 100 págs", icon: "book" },
  night_owl: { title: "Coruja noturna", icon: "moon" },
};

const SIZE_CLASSES = {
  xs: { box: "h-4 w-4", icon: "h-3.5 w-3.5", px: 16 },
  sm: { box: "h-5 w-5", icon: "h-3.5 w-3.5", px: 20 },
  md: { box: "h-9 w-9", icon: "h-4 w-4", px: 36 },
  lg: { box: "h-12 w-12", icon: "h-5 w-5", px: 48 },
} as const;

export function BadgeArtwork({
  badgeKey,
  icon,
  size = "xs",
  className = "",
}: {
  badgeKey: string;
  icon: string;
  size?: keyof typeof SIZE_CLASSES;
  className?: string;
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const src = `/badges/${badgeKey}.webp`;

  useEffect(() => {
    setImgFailed(false);
  }, [src]);

  const Icon = BADGE_ICONS[icon] ?? Award;
  const dims = SIZE_CLASSES[size];

  if (!imgFailed) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={src}
        alt=""
        width={dims.px}
        height={dims.px}
        loading="lazy"
        decoding="async"
        onError={() => setImgFailed(true)}
        className={`${dims.box} shrink-0 rounded-full object-cover ${className}`}
      />
    );
  }

  return <Icon className={`${dims.icon} shrink-0 ${className}`} aria-hidden="true" />;
}
