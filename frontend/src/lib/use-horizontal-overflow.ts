"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Monitora overflow horizontal de um container rolável para exibir pista visual
 * (fade lateral) apenas quando existe conteúdo extra à direita.
 */
export function useHorizontalOverflow<T extends HTMLElement = HTMLDivElement>(
  layoutKey?: string | number | boolean,
) {
  const scrollRef = useRef<T>(null);
  const [hasRightFade, setHasRightFade] = useState(false);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;

    const updateFade = () => {
      setHasRightFade(el.scrollWidth - el.clientWidth - el.scrollLeft > 2);
    };

    updateFade();
    el.addEventListener("scroll", updateFade, { passive: true });
    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined") {
      observer = new ResizeObserver(updateFade);
      observer.observe(el);
    }
    window.addEventListener("resize", updateFade, { passive: true });
    return () => {
      el.removeEventListener("scroll", updateFade);
      observer?.disconnect();
      window.removeEventListener("resize", updateFade);
    };
  }, [layoutKey]);

  return { scrollRef, hasRightFade };
}
