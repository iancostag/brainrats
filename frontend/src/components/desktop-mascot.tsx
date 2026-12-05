"use client";

import { useEffect, useState } from "react";

const DESKTOP_MEDIA = "(min-width: 1024px)";

/**
 * Renderiza o mascote apenas em viewports desktop (`lg+`), evitando que o navegador
 * baixe `mascot.png` (122 KB) em dispositivos móveis onde fica oculto.
 */
export function DesktopMascot({
  width,
  height,
  className = "",
}: {
  width: number;
  height: number;
  className?: string;
}) {
  const [isDesktop, setIsDesktop] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return;
    const mq = window.matchMedia(DESKTOP_MEDIA);
    const update = () => setIsDesktop(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  if (!isDesktop) return null;

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src="/mascot.png"
      alt=""
      width={width}
      height={height}
      aria-hidden="true"
      decoding="async"
      className={className}
    />
  );
}
