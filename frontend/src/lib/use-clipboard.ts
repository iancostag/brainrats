"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/** Copia texto identificando o item ativo e expõe feedback temporário sem vazar timers. */
export function useKeyedClipboardFeedback<T extends string = string>(timeoutMs = 1800) {
  const [copiedKey, setCopiedKey] = useState<T | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const copy = useCallback(
    async (key: T, text: string) => {
      try {
        if (typeof navigator !== "undefined" && navigator.clipboard) {
          await navigator.clipboard.writeText(text);
        }
      } catch {
        // Ignora falha silenciosa de permissão em contexto não-seguro.
      }
      setCopiedKey(key);
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => {
        setCopiedKey((prev) => (prev === key ? null : prev));
      }, timeoutMs);
    },
    [timeoutMs],
  );

  return { copiedKey, copy };
}

/** Copia texto para a área de transferência e expõe feedback temporário sem vazar timers. */
export function useClipboardFeedback(timeoutMs = 1800) {
  const { copiedKey, copy: copyKeyed } = useKeyedClipboardFeedback<"default">(timeoutMs);
  const copy = useCallback((text: string) => copyKeyed("default", text), [copyKeyed]);
  return { copied: copiedKey === "default", copy };
}
