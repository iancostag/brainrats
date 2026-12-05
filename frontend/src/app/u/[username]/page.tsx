"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";

import { ProfileContent } from "@/components/profile-content";
import { ErrorState, LoadingState } from "@/components/ui";
import { fetchPublicProfile, type PublicProfile } from "@/lib/api";

export default function PublicProfilePage() {
  const params = useParams<{ username: string }>();
  const username = String(params?.username ?? "");
  const [profile, setProfile] = useState<PublicProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [reloadSeq, setReloadSeq] = useState(0);

  useEffect(() => {
    if (!username) return;
    setLoading(true);
    setError(null);
    fetchPublicProfile(username)
      .then(setProfile)
      .catch((err) =>
        setError(
          err instanceof Error
            ? err.message
            : "Perfil público não encontrado ou desativado.",
        ),
      )
      .finally(() => setLoading(false));
  }, [username, reloadSeq]);

  return (
    <main className="mx-auto flex min-h-screen max-w-4xl flex-col gap-6 px-4 py-8 sm:px-6">
      <div className="flex items-center justify-between">
        <Link href="/" className="btn btn-sm btn-secondary">
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" /> Voltar ao BrainRats
        </Link>
        <span className="font-extrabold tracking-tight text-ink-strong">
          Brain<span className="text-accent-text">Rats</span>
        </span>
      </div>

      {loading ? (
        <>
          <h1 className="sr-only">Perfil público de @{username}</h1>
          <LoadingState label="Carregando perfil público..." />
        </>
      ) : error || !profile ? (
        <>
          <h1 className="text-xl font-extrabold text-ink-strong">Perfil indisponível</h1>
          <ErrorState
            message={error ?? "Perfil público indisponível."}
            onRetry={() => setReloadSeq((n) => n + 1)}
          />
        </>
      ) : (
        <ProfileContent profile={profile} headingLevel="h1" />
      )}
    </main>
  );
}
