"use client";

import { lazy, Suspense } from "react";

const LazyMarkdownContent = lazy(() =>
  import("@/components/markdown-content").then((m) => ({ default: m.MarkdownContent })),
);

const MARKDOWN_SYNTAX_RE = /[*_`[\]#>~|\n]|https?:\/\/|^\s*(?:[-+]|\d+\.)\s/m;

/**
 * Evita carregar o parser completo (react-markdown + remark-gfm) quando a nota é texto puro,
 * carregando-o sob demanda apenas para descrições com sintaxe Markdown.
 */
export function SmartMarkdownContent({
  content,
  className = "",
}: {
  content: string;
  className?: string;
}) {
  const plainFallback = (
    <div
      className={`min-w-0 break-words whitespace-pre-wrap text-sm leading-relaxed text-ink-3 ${className}`}
    >
      {content}
    </div>
  );

  if (!MARKDOWN_SYNTAX_RE.test(content)) {
    return plainFallback;
  }

  return (
    <Suspense fallback={plainFallback}>
      <LazyMarkdownContent content={content} className={className} />
    </Suspense>
  );
}
