"use client";

import {
  Check,
  Code2,
  ExternalLink,
  Flag,
  Github,
  MessageSquare,
  Pencil,
  PenLine,
  RotateCcw,
  ShieldAlert,
  Trash2,
  X,
  type LucideIcon,
} from "lucide-react";
import { memo, useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";

import { ActionMenu, type ActionMenuItem } from "@/components/action-menu";
import { CategoryBadge } from "@/components/lane-badge";
import { SmartMarkdownContent } from "@/components/markdown-preview";
import { Avatar, Notice } from "@/components/ui";
import {
  addComment,
  deleteCheckin,
  deleteComment,
  moderateCheckin,
  reportCheckin,
  toggleReaction,
  updateCheckin,
  type CheckIn,
  type ReactionType,
  type ScoringMode,
} from "@/lib/api";
import {
  CATEGORY_META,
  formatMetadataChips,
  formatPointsLabel,
  formatStudyDate,
} from "@/lib/categories";
import { applyOptimisticReaction } from "@/lib/queries";
import { safeExternalUrl, safeImageUrl } from "@/lib/url";

interface CheckinCardProps {
  checkin: CheckIn;
  currentUserId: string;
  isChallengeAdmin: boolean;
  isMember: boolean;
  scoringMode: ScoringMode;
  headingLevel?: "h3" | "h4";
  onUpdated: (updated: CheckIn, opts?: { affectsScore?: boolean }) => void;
  onDeleted?: (checkinId: string) => void;
  onOpenProfile?: (username: string) => void;
}

const REACTION_ITEMS: Array<{ type: ReactionType; emoji: string; label: string }> = [
  { type: "fire", emoji: "🔥", label: "Fogo" },
  { type: "rocket", emoji: "🚀", label: "Foguete" },
  { type: "brain", emoji: "🧠", label: "Cérebro" },
  { type: "clap", emoji: "👏", label: "Palmas" },
];

const SOURCE_LABELS: Record<CheckIn["source"], string> = {
  manual: "Manual",
  github: "GitHub Auto",
  leetcode: "LeetCode Auto",
};

export const CheckinCard = memo(function CheckinCard({
  checkin,
  currentUserId,
  isChallengeAdmin,
  isMember,
  scoringMode,
  headingLevel = "h3",
  onUpdated,
  onDeleted,
  onOpenProfile,
}: CheckinCardProps) {
  const TitleHeading = headingLevel;
  const isAuthor = checkin.user_id === currentUserId;

  const [editing, setEditing] = useState(false);
  const [editTitle, setEditTitle] = useState(checkin.title);
  const [editDescription, setEditDescription] = useState(checkin.description ?? "");

  const [commentText, setCommentText] = useState("");
  const [showCommentBox, setShowCommentBox] = useState(false);
  const [showReportBox, setShowReportBox] = useState(false);
  const [reportReason, setReportReason] = useState("");

  const [showModerateBox, setShowModerateBox] = useState(false);
  const [moderateReason, setModerateReason] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [imageZoomed, setImageZoomed] = useState(false);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const commentBtnRef = useRef<HTMLButtonElement>(null);
  const actionMenuRef = useRef<HTMLDivElement>(null);
  const commentInputRef = useRef<HTMLInputElement>(null);
  const reportInputRef = useRef<HTMLInputElement>(null);
  const moderateInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (showCommentBox) commentInputRef.current?.focus();
  }, [showCommentBox]);

  useEffect(() => {
    if (showReportBox) reportInputRef.current?.focus();
  }, [showReportBox]);

  useEffect(() => {
    if (showModerateBox) moderateInputRef.current?.focus();
  }, [showModerateBox]);

  function focusActionMenuTrigger() {
    actionMenuRef.current?.querySelector<HTMLButtonElement>('button[aria-haspopup="menu"]')?.focus();
  }

  function closeCommentBox(restoreFocus = false) {
    setShowCommentBox(false);
    if (restoreFocus) commentBtnRef.current?.focus();
  }

  function closeReportBox(restoreFocus = false) {
    setShowReportBox(false);
    if (restoreFocus) focusActionMenuTrigger();
  }

  function closeModerateBox(restoreFocus = false) {
    setShowModerateBox(false);
    if (restoreFocus) focusActionMenuTrigger();
  }

  async function runAction(
    fn: () => Promise<CheckIn>,
    opts?: { affectsScore?: boolean },
  ) {
    setError(null);
    setBusy(true);
    try {
      const updated = await fn();
      onUpdated(updated, opts);
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao processar ação.");
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function handleOptimisticReaction(reaction: ReactionType) {
    setError(null);
    const previous = checkin;
    onUpdated(applyOptimisticReaction(checkin, reaction));
    try {
      const serverUpdated = await toggleReaction(checkin.id, reaction);
      onUpdated(serverUpdated);
    } catch (err) {
      onUpdated(previous);
      setError(err instanceof Error ? err.message : "Erro ao reagir.");
    }
  }

  function handleEscape(
    event: KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>,
    closeFn: () => void,
  ) {
    if (event.key === "Escape") {
      event.preventDefault();
      closeFn();
    }
  }

  async function handleSaveEdit(event: FormEvent) {
    event.preventDefault();
    const ok = await runAction(() =>
      updateCheckin(checkin.id, {
        title: editTitle.trim(),
        description: editDescription,
      }),
    );
    if (ok) setEditing(false);
  }

  async function handleDeleteSelf() {
    setError(null);
    setBusy(true);
    try {
      await deleteCheckin(checkin.id, false);
      setConfirmDelete(false);
      onDeleted?.(checkin.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao excluir check-in.");
    } finally {
      setBusy(false);
    }
  }

  async function handleAddComment(event: FormEvent) {
    event.preventDefault();
    if (!commentText.trim()) return;
    const ok = await runAction(() => addComment(checkin.id, commentText.trim()));
    if (ok) {
      setCommentText("");
      setShowCommentBox(false);
    }
  }

  async function handleDeleteComment(commentId: string) {
    await runAction(() => deleteComment(commentId));
  }

  async function handleReport(event: FormEvent) {
    event.preventDefault();
    if (!reportReason.trim()) return;
    const ok = await runAction(() => reportCheckin(checkin.id, reportReason.trim()));
    if (ok) {
      setReportReason("");
      setShowReportBox(false);
    }
  }

  async function handleConfirmInvalidate(event: FormEvent) {
    event.preventDefault();
    const ok = await runAction(
      () =>
        moderateCheckin(
          checkin.id,
          "invalidate",
          moderateReason.trim() || "Invalidado pelo criador do desafio.",
        ),
      { affectsScore: true },
    );
    if (ok) {
      setModerateReason("");
      setShowModerateBox(false);
    }
  }

  const isInvalidated = checkin.status === "invalidated";
  const metadataChips = formatMetadataChips(checkin.category_slug, checkin.metadata_json);
  const pointsLabel = formatPointsLabel(checkin.points_awarded, scoringMode, checkin.status);
  const safeEvidence = safeExternalUrl(checkin.evidence_url);
  const safeImage = safeImageUrl(checkin.image_url);

  const menuItems: ActionMenuItem[] = [];
  if (isAuthor && !editing) {
    menuItems.push({
      label: "Editar título e notas",
      icon: Pencil,
      onSelect: () => {
        setEditTitle(checkin.title);
        setEditDescription(checkin.description ?? "");
        setEditing(true);
      },
    });
    if (onDeleted) {
      menuItems.push({
        label: "Excluir check-in",
        icon: Trash2,
        tone: "danger",
        disabled: busy,
        onSelect: () => setConfirmDelete(true),
      });
    }
  }
  if (isMember && !isAuthor) {
    menuItems.push({
      label: "Denunciar",
      icon: Flag,
      onSelect: () => setShowReportBox(true),
    });
  }
  if (isChallengeAdmin) {
    menuItems.push(
      isInvalidated
        ? {
            label: "Restaurar pontos",
            icon: RotateCcw,
            disabled: busy,
            onSelect: () =>
              void runAction(() => moderateCheckin(checkin.id, "restore"), { affectsScore: true }),
          }
        : {
            label: "Invalidar",
            icon: ShieldAlert,
            tone: "danger",
            disabled: busy,
            onSelect: () => setShowModerateBox(true),
          },
    );
  }

  return (
    <article
      className={`group flex flex-col gap-3 px-4 py-4 transition-colors sm:px-5 ${
        isInvalidated ? "bg-red-50/70" : "hover:bg-well/60"
      }`}
    >
      <CheckinHeader
        checkin={checkin}
        pointsLabel={pointsLabel}
        isInvalidated={isInvalidated}
        onOpenProfile={onOpenProfile}
      />

      {editing ? (
        <form onSubmit={handleSaveEdit} className="flex flex-col gap-2 sm:pl-[3.25rem]">
          <input
            type="text"
            value={editTitle}
            onChange={(e) => setEditTitle(e.target.value)}
            onKeyDown={(e) => handleEscape(e, () => setEditing(false))}
            aria-label="Editar título do check-in"
            className="field"
            required
          />
          <textarea
            rows={3}
            value={editDescription}
            onChange={(e) => setEditDescription(e.target.value)}
            onKeyDown={(e) => handleEscape(e, () => setEditing(false))}
            placeholder="Descrição livre (aceita Markdown e blocos de código)..."
            aria-label="Editar descrição do check-in"
            className="field py-2"
          />
          <div className="flex gap-2">
            <button type="submit" disabled={busy} className="btn btn-sm btn-dark">
              <Check className="h-3.5 w-3.5" aria-hidden="true" /> Salvar
            </button>
            <button
              type="button"
              onClick={() => setEditing(false)}
              className="btn btn-sm btn-secondary"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" /> Cancelar{" "}
              <span className="hidden md:inline">(Esc)</span>
            </button>
          </div>
        </form>
      ) : (
        <div className="min-w-0 sm:pl-[3.25rem]">
          <TitleHeading
            className={`break-words text-[15px] leading-snug font-bold text-ink-strong ${
              isInvalidated ? "line-through decoration-red-700/60" : ""
            }`}
          >
            {checkin.title}
          </TitleHeading>
          {checkin.description && (
            <SmartMarkdownContent content={checkin.description} className="mt-1" />
          )}
          {safeImage && (
            <div className="mt-2.5">
              <button
                type="button"
                aria-pressed={imageZoomed}
                aria-label={
                  imageZoomed
                    ? `Reduzir evidência visual de ${checkin.title}`
                    : `Ampliar evidência visual de ${checkin.title}`
                }
                onClick={() => setImageZoomed((prev) => !prev)}
                className="block overflow-hidden rounded-xl border border-lane bg-well text-left"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={safeImage}
                  alt={`Evidência visual de ${checkin.title}`}
                  loading="lazy"
                  decoding="async"
                  className={
                    imageZoomed
                      ? "max-h-[32rem] w-auto object-contain"
                      : "h-48 w-full max-w-sm object-cover"
                  }
                />
              </button>
            </div>
          )}
          {(metadataChips.length > 0 || safeEvidence) && (
            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              {metadataChips.map((chip, idx) => (
                <span
                  key={`${chip}-${idx}`}
                  className="well px-2 py-0.5 font-mono text-[11px] font-medium text-ink-3"
                >
                  {chip}
                </span>
              ))}
              {safeEvidence && (
                <a
                  href={safeEvidence}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-11 items-center gap-1 rounded-md px-1.5 text-xs font-semibold text-link hover:underline sm:min-h-7"
                >
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" /> Ver evidência
                </a>
              )}
            </div>
          )}
          {isInvalidated && checkin.invalidation_reason && (
            <p className="mt-2 text-xs font-medium text-red-800">
              Motivo da invalidação: {checkin.invalidation_reason}
            </p>
          )}
        </div>
      )}

      {confirmDelete && (
        <Notice
          tone="error"
          className="flex-wrap sm:ml-[3.25rem]"
          action={
            <div className="flex gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleDeleteSelf()}
                className="btn btn-sm btn-danger"
              >
                Confirmar exclusão
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="btn btn-sm btn-secondary"
              >
                Cancelar
              </button>
            </div>
          }
        >
          Excluir este check-in permanentemente? Seus pontos neste desafio serão recalculados.
        </Notice>
      )}

      {isChallengeAdmin && checkin.reports.length > 0 && (
        <div className="rounded-xl border border-amber-700/25 bg-amber-50 p-3 text-xs text-amber-950 sm:ml-[3.25rem]">
          <div className="flex items-center gap-1.5 font-bold">
            <ShieldAlert className="h-4 w-4 text-amber-700" aria-hidden="true" />
            Denúncias ({checkin.reports.length})
          </div>
          <ul className="mt-1 space-y-1 text-amber-900">
            {checkin.reports.map((rep) => (
              <li key={rep.id}>
                @{rep.reporter_username}: {rep.reason} ({rep.status})
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-1 sm:pl-[3.25rem]">
        <div className="flex flex-wrap gap-1" role="group" aria-label="Reações">
          {REACTION_ITEMS.map((item) => {
            const count = checkin.reactions[item.type] ?? 0;
            const active = checkin.user_reactions.includes(item.type);
            return (
              <button
                key={item.type}
                type="button"
                disabled={!isMember}
                aria-label={`Reagir com ${item.label} (${count})`}
                aria-pressed={active}
                onClick={() => void handleOptimisticReaction(item.type)}
                className={`inline-flex min-h-11 min-w-11 items-center justify-center gap-1 rounded-full border px-2 text-xs font-semibold transition-[background-color,border-color,transform] active:scale-95 sm:min-h-9 sm:min-w-10 ${
                  active
                    ? "border-accent/50 bg-accent/10 text-accent-strong"
                    : count > 0
                      ? "border-lane bg-card text-ink-2 hover:border-lane-strong hover:text-ink-strong"
                      : "border-lane-soft bg-well/60 text-ink-2 hover:border-lane hover:bg-card hover:text-ink-strong"
                } disabled:opacity-60`}
              >
                <span aria-hidden="true">{item.emoji}</span>
                {count > 0 && <span className="font-score text-sm">{count}</span>}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-0.5">
          {isMember && (
            <button
              ref={commentBtnRef}
              type="button"
              aria-expanded={showCommentBox}
              onClick={() => setShowCommentBox((prev) => !prev)}
              className="btn btn-sm btn-ghost"
            >
              <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
              Comentar
              {checkin.comments.length > 0 && (
                <span className="font-score text-sm">{checkin.comments.length}</span>
              )}
            </button>
          )}
          <div ref={actionMenuRef}>
            <ActionMenu items={menuItems} label="Mais ações do check-in" />
          </div>
        </div>
      </div>

      {showModerateBox && !isInvalidated && (
        <form
          onSubmit={handleConfirmInvalidate}
          className="animate-reveal flex flex-col gap-2 rounded-xl border border-red-600/30 bg-red-50 p-3 sm:ml-[3.25rem]"
        >
          <span className="text-xs font-semibold text-red-950">
            Confirmar invalidação (
            {scoringMode === "checkin"
              ? "este estudo perderá o ponto e outro check-in válido do dia poderá assumir o ponto único"
              : "os pontos serão removidos do ranking"}
            ):
          </span>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              ref={moderateInputRef}
              type="text"
              value={moderateReason}
              onChange={(e) => setModerateReason(e.target.value)}
              onKeyDown={(e) => handleEscape(e, () => closeModerateBox(true))}
              placeholder="Motivo visível no card (ex.: commit vazio / fora do escopo)..."
              aria-label="Motivo da invalidação"
              className="field min-h-10 flex-1 border-red-600/40 bg-card text-xs"
              required
            />
            <div className="flex gap-2">
              <button
                type="submit"
                disabled={busy}
                className="btn btn-sm btn-danger min-h-10"
              >
                Confirmar
              </button>
              <button
                type="button"
                onClick={() => closeModerateBox(true)}
                className="btn btn-sm btn-secondary min-h-10"
              >
                Cancelar
              </button>
            </div>
          </div>
        </form>
      )}

      {showReportBox && (
        <form
          onSubmit={handleReport}
          className="animate-reveal flex flex-col gap-2 sm:ml-[3.25rem] sm:flex-row"
        >
          <input
            ref={reportInputRef}
            type="text"
            value={reportReason}
            onChange={(e) => setReportReason(e.target.value)}
            onKeyDown={(e) => handleEscape(e, () => closeReportBox(true))}
            placeholder="Descreva o motivo da denúncia..."
            aria-label="Motivo da denúncia"
            className="field min-h-10 flex-1 text-xs"
            required
          />
          <div className="flex gap-2">
            <button
              type="submit"
              disabled={busy}
              className="btn btn-sm btn-warning min-h-10"
            >
              Enviar denúncia
            </button>
            <button
              type="button"
              onClick={() => closeReportBox(true)}
              className="btn btn-sm btn-secondary min-h-10"
            >
              Cancelar
            </button>
          </div>
        </form>
      )}

      {checkin.comments.length > 0 && (
        <ul className="well space-y-1.5 px-3 py-2.5 sm:ml-[3.25rem]">
          {checkin.comments.map((cm) => {
            const canDeleteComment = cm.user_id === currentUserId || isChallengeAdmin;
            return (
              <li
                key={cm.id}
                className="flex items-start justify-between gap-2 text-xs text-ink-3"
              >
                <span className="min-w-0 break-words">
                  <span className="font-semibold text-ink-strong">{cm.display_name}</span>{" "}
                  <span className="font-mono text-ink-muted">@{cm.username}:</span> {cm.content}
                </span>
                {canDeleteComment && (
                  <button
                    type="button"
                    disabled={busy}
                    aria-label="Excluir comentário"
                    onClick={() => void handleDeleteComment(cm.id)}
                    className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-ink-muted hover:bg-lane-soft hover:text-red-800 sm:h-8 sm:w-8"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {isMember && showCommentBox && (
        <form
          onSubmit={handleAddComment}
          className="animate-reveal flex min-w-0 flex-wrap items-center gap-2 sm:ml-[3.25rem]"
        >
          <input
            ref={commentInputRef}
            type="text"
            value={commentText}
            onChange={(e) => setCommentText(e.target.value)}
            onKeyDown={(e) => handleEscape(e, () => closeCommentBox(true))}
            placeholder="Adicionar comentário..."
            aria-label="Adicionar comentário"
            className="field min-h-10 min-w-0 flex-1 text-xs"
          />
          <button
            type="submit"
            disabled={busy || !commentText.trim()}
            className="btn btn-sm btn-secondary min-h-10"
          >
            Comentar
          </button>
        </form>
      )}

      {error && (
        <Notice tone="error" onDismiss={() => setError(null)} className="sm:ml-[3.25rem]">
          {error}
        </Notice>
      )}
    </article>
  );
});

const SOURCE_ICONS: Record<CheckIn["source"], LucideIcon> = {
  manual: PenLine,
  github: Github,
  leetcode: Code2,
};

const SOURCE_CHIP_CLASSES: Record<CheckIn["source"], string> = {
  manual: "bg-well text-ink-2 ring-lane",
  github: "bg-well text-ink-3 ring-lane",
  leetcode: "bg-well text-ink-3 ring-lane",
};

export function SourceChip({ source, suffix }: { source: CheckIn["source"]; suffix?: string }) {
  const Icon = SOURCE_ICONS[source];
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ${SOURCE_CHIP_CLASSES[source]}`}
    >
      <Icon className="h-3 w-3" aria-hidden="true" />
      {SOURCE_LABELS[source]}
      {suffix}
    </span>
  );
}

export function PointsPill({
  label,
  invalidated,
  scored,
}: {
  label: string;
  invalidated: boolean;
  scored: boolean;
}) {
  return (
    <span
      className={`inline-flex shrink-0 items-center rounded-full px-2.5 py-0.5 font-score text-sm ${
        invalidated
          ? "bg-red-100 text-red-900"
          : scored
            ? "bg-accent/12 text-accent-strong ring-1 ring-accent/25"
            : "bg-well text-ink-2 ring-1 ring-lane-soft"
      }`}
    >
      {label}
    </span>
  );
}

export function CheckinHeader({
  checkin,
  pointsLabel,
  isInvalidated,
  sourceSuffix,
  scored,
  onOpenProfile,
}: {
  checkin: CheckIn;
  pointsLabel: string;
  isInvalidated: boolean;
  sourceSuffix?: string;
  scored?: boolean;
  onOpenProfile?: (username: string) => void;
}) {
  return (
    <div className="flex items-start gap-3">
      {onOpenProfile ? (
        <button
          type="button"
          onClick={() => onOpenProfile(checkin.username)}
          aria-label={`Ver perfil de ${checkin.display_name}`}
          className="shrink-0 rounded-full transition-opacity hover:opacity-85"
        >
          <Avatar name={checkin.display_name} src={checkin.avatar_url} />
        </button>
      ) : (
        <Avatar name={checkin.display_name} src={checkin.avatar_url} />
      )}
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2">
          <p className="flex min-w-0 flex-wrap items-baseline gap-x-1.5 leading-6">
            {onOpenProfile ? (
              <button
                type="button"
                onClick={() => onOpenProfile(checkin.username)}
                className="truncate text-left font-bold text-ink-strong transition-colors hover:text-accent-text"
              >
                {checkin.display_name}
              </button>
            ) : (
              <span className="truncate font-bold text-ink-strong">{checkin.display_name}</span>
            )}
            <span className="font-mono text-xs text-ink-muted">@{checkin.username}</span>
          </p>
          <PointsPill
            label={pointsLabel}
            invalidated={isInvalidated}
            scored={scored ?? checkin.points_awarded > 0}
          />
        </div>
        <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-ink-2">
          <time dateTime={checkin.study_date} className="font-medium">
            {formatStudyDate(checkin.study_date)}
          </time>
          <span aria-hidden="true" className="text-ink-faint">
            ·
          </span>
          {CATEGORY_META[checkin.category_slug] && <CategoryBadge slug={checkin.category_slug} />}
          <SourceChip source={checkin.source} suffix={sourceSuffix} />
        </div>
      </div>
    </div>
  );
}
