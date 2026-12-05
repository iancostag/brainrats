"use client";

import { ExternalLink, Pencil, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";

import { ModalDialog } from "@/components/modal-dialog";
import { ProfileContent } from "@/components/profile-content";
import { ErrorState, LoadingState } from "@/components/ui";
import { fetchMemberProfile, type PublicProfile } from "@/lib/api";

interface UserProfileModalProps {
  username: string | null;
  currentUsername: string;
  onClose: () => void;
  onEditOwnProfile?: () => void;
}

/**
 * Exibe o perfil de qualquer participante do grupo (ou o próprio):
 * no desktop abre como modal centralizado; no celular abre como bottom sheet.
 */
export function UserProfileModal({
  username,
  currentUsername,
  onClose,
  onEditOwnProfile,
}: UserProfileModalProps) {
  const [profile, setProfile] = useState<PublicProfile | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reloadSeq, setReloadSeq] = useState(0);

  useEffect(() => {
    if (!username) return;
    let active = true;
    setLoading(true);
    setError(null);
    setProfile(null);
    fetchMemberProfile(username)
      .then((data) => {
        if (active) setProfile(data);
      })
      .catch((err) => {
        if (active) {
          setError(
            err instanceof Error ? err.message : "Não foi possível carregar este perfil.",
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [username, reloadSeq]);

  const isOwn = username ? username.toLowerCase() === currentUsername.toLowerCase() : false;

  return (
    <ModalDialog
      open={Boolean(username)}
      onClose={onClose}
      labelledBy="profile-modal-title"
      maxWidthClass="sm:max-w-2xl"
      panelClassName="relative flex w-full flex-col gap-4 border border-lane bg-canvas p-5 pb-[calc(1.5rem+env(safe-area-inset-bottom))] shadow-raised sm:p-6"
    >
      {/* Alça visual do bottom sheet no celular */}
      <div
        aria-hidden="true"
        className="mx-auto mb-1 h-1.5 w-12 shrink-0 rounded-full bg-lane-strong sm:hidden"
      />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <span id="profile-modal-title" className="eyebrow">
          {isOwn ? "Seu perfil" : "Perfil do participante"}
        </span>
        <div className="flex flex-wrap items-center gap-2">
          {isOwn && onEditOwnProfile && (
            <button
              type="button"
              onClick={onEditOwnProfile}
              className="btn btn-sm btn-secondary"
            >
              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
              Editar perfil
            </button>
          )}
          {profile?.is_public_profile && (
            <Link
              href={`/u/${profile.username}`}
              className="btn btn-sm btn-secondary"
              onClick={onClose}
            >
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              Página pública
            </Link>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar perfil"
            className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-lane bg-card text-ink-2 transition-colors hover:border-lane-strong hover:text-ink-strong sm:h-9 sm:w-9"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {loading ? (
        <LoadingState label={`Carregando @${username ?? ""}...`} />
      ) : error || !profile ? (
        <ErrorState
          message={error ?? "Perfil indisponível."}
          onRetry={() => setReloadSeq((n) => n + 1)}
        />
      ) : (
        <ProfileContent profile={profile} headingLevel="h2" />
      )}
    </ModalDialog>
  );
}
