"use client";

import { CloudUpload, Download, Share, Smartphone, Trash2, WifiOff, X } from "lucide-react";
import { useEffect, useState } from "react";

import {
  flushOfflineQueue,
  getOfflineQueue,
  removeOfflineCheckin,
  subscribeOfflineQueue,
  type QueuedCheckin,
} from "@/lib/offline-queue";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

const DISMISS_STORAGE_KEY = "brainrats_pwa_install_dismissed_until";
const DISMISS_DURATION_MS = 7 * 24 * 60 * 60 * 1000;

function isStandaloneMode(): boolean {
  if (typeof window === "undefined") return false;
  const mediaStandalone = window.matchMedia?.("(display-mode: standalone)").matches ?? false;
  const iosStandalone = Boolean((window.navigator as { standalone?: boolean }).standalone);
  return mediaStandalone || iosStandalone;
}

function isIosSafariBrowser(): boolean {
  if (typeof window === "undefined") return false;
  const ua = window.navigator.userAgent;
  const isIos =
    /iPad|iPhone|iPod/.test(ua) ||
    (window.navigator.platform === "MacIntel" && window.navigator.maxTouchPoints > 1);
  const isSafari = /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS|OPiOS/.test(ua);
  return isIos && isSafari;
}

function isInstallDismissed(): boolean {
  if (typeof window === "undefined") return true;
  const raw = window.localStorage.getItem(DISMISS_STORAGE_KEY);
  if (!raw) return false;
  const until = Number(raw);
  return Number.isFinite(until) && Date.now() < until;
}

export function PwaControls() {
  const [isOnline, setIsOnline] = useState(true);
  const [queue, setQueue] = useState<QueuedCheckin[]>([]);
  const [flushing, setFlushing] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [showIosHint, setShowIosHint] = useState(false);
  const [installing, setInstalling] = useState(false);
  const [dismissed, setDismissed] = useState(true);
  const [hasFab, setHasFab] = useState(false);

  useEffect(() => {
    const syncFab = () => {
      setHasFab(document.documentElement.dataset.hasFab === "true");
    };
    syncFab();
    window.addEventListener("brainrats:fab-visibility", syncFab);
    return () => window.removeEventListener("brainrats:fab-visibility", syncFab);
  }, []);

  useEffect(() => {
    setIsOnline(window.navigator.onLine);
    setQueue(getOfflineQueue());

    const syncQueue = () => setQueue(getOfflineQueue());
    const unsubQueue = subscribeOfflineQueue(syncQueue);

    const handleOnline = () => {
      setIsOnline(true);
      if (getOfflineQueue().some((item) => !item.permanent)) {
        setFlushing(true);
        void flushOfflineQueue().finally(() => {
          setFlushing(false);
          setQueue(getOfflineQueue());
        });
      }
    };
    const handleOffline = () => setIsOnline(false);

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    const standalone = isStandaloneMode();
    const alreadyDismissed = isInstallDismissed();
    setDismissed(standalone || alreadyDismissed);

    if (!standalone && !alreadyDismissed && isIosSafariBrowser()) {
      setShowIosHint(true);
    }

    const handleBeforeInstall = (event: Event) => {
      event.preventDefault();
      if (isStandaloneMode() || isInstallDismissed()) return;
      setDeferredPrompt(event as BeforeInstallPromptEvent);
      setShowIosHint(false);
      setDismissed(false);
    };

    const handleAppInstalled = () => {
      setDeferredPrompt(null);
      setShowIosHint(false);
      setDismissed(true);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstall);
    window.addEventListener("appinstalled", handleAppInstalled);

    return () => {
      unsubQueue();
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
      window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
      window.removeEventListener("appinstalled", handleAppInstalled);
    };
  }, []);

  function handleDismiss() {
    if (typeof window !== "undefined") {
      window.localStorage.setItem(DISMISS_STORAGE_KEY, String(Date.now() + DISMISS_DURATION_MS));
    }
    setDeferredPrompt(null);
    setShowIosHint(false);
    setDismissed(true);
  }

  async function handleInstallClick() {
    if (!deferredPrompt) return;
    setInstalling(true);
    try {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === "accepted") {
        setDeferredPrompt(null);
        setDismissed(true);
      }
    } finally {
      setInstalling(false);
    }
  }

  async function handleManualFlush() {
    setFlushing(true);
    try {
      await flushOfflineQueue({ includePermanent: true });
      setQueue(getOfflineQueue());
    } finally {
      setFlushing(false);
    }
  }

  const queuedCount = queue.length;
  const failedItem = queue.find((item) => item.permanent && item.lastError);
  const showInstallBanner = !dismissed && (deferredPrompt !== null || showIosHint);

  return (
    <>
      {!isOnline && (
        <div
          role="status"
          aria-live="polite"
          className="relative z-40 border-b border-gold/40 bg-shell px-4 pb-2 pt-[calc(0.5rem+env(safe-area-inset-top))] text-xs font-medium text-amber-200 lg:pl-[5.5rem] xl:pl-64"
        >
          <div className="mx-auto flex max-w-[76rem] flex-wrap items-center justify-center gap-2 text-center">
            <WifiOff className="h-3.5 w-3.5 shrink-0 text-gold" aria-hidden="true" />
            <span>
              Sem conexão com a internet. Check-ins manuais serão salvos na fila local
              {queuedCount > 0 ? ` (${queuedCount} pendente(s))` : ""}.
            </span>
          </div>
        </div>
      )}

      {isOnline && queuedCount > 0 && (
        <div
          role={failedItem ? "alert" : "status"}
          aria-live={failedItem ? undefined : "polite"}
          className={`relative z-40 border-b bg-shell px-4 pb-2 pt-[calc(0.5rem+env(safe-area-inset-top))] text-xs font-medium lg:pl-[5.5rem] xl:pl-64 ${
            failedItem ? "border-red-500/40 text-red-200" : "border-success/40 text-emerald-200"
          }`}
        >
          <div className="mx-auto flex max-w-[76rem] flex-wrap items-center justify-center gap-2.5 text-center">
            <CloudUpload
              className={`h-3.5 w-3.5 shrink-0 ${failedItem ? "text-red-300" : "text-success"}`}
              aria-hidden="true"
            />
            <span>
              {flushing
                ? "Enviando check-ins salvos offline..."
                : failedItem
                  ? `Falha ao enviar "${failedItem.payload.title}": ${failedItem.lastError}`
                  : `${queuedCount} check-in(s) salvo(s) offline aguardando envio.`}
            </span>
            {!flushing && (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => void handleManualFlush()}
                  className="inline-flex min-h-11 items-center rounded-lg bg-accent px-3 py-1 text-xs font-bold text-white hover:bg-accent-hover sm:min-h-8"
                >
                  {failedItem ? "Tentar novamente" : "Enviar agora"}
                </button>
                {failedItem && (
                  <button
                    type="button"
                    onClick={() => removeOfflineCheckin(failedItem.id)}
                    className="inline-flex min-h-11 items-center gap-1 rounded-lg border border-white/15 px-2.5 py-1 text-xs font-semibold text-slate-200 hover:bg-white/10 sm:min-h-8"
                  >
                    <Trash2 className="h-3 w-3" aria-hidden="true" /> Descartar
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {showInstallBanner && (
        <aside
          aria-label="Instalar aplicativo BrainRats"
          className={`fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom))] left-3 z-40 rounded-xl border border-shell-line bg-shell p-3.5 text-white shadow-raised lg:right-5 lg:bottom-5 lg:left-auto lg:w-96 ${
            hasFab ? "right-20" : "right-3"
          }`}
        >
          <div className="flex items-start gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/icon-192.png"
              alt="Ícone BrainRats"
              width={40}
              height={40}
              className="h-10 w-10 shrink-0 rounded-lg border border-shell-line object-cover"
            />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold text-white">Instalar BrainRats no celular</p>
              {deferredPrompt ? (
                <>
                  <p className="mt-0.5 text-xs leading-relaxed text-slate-300">
                    Abra em tela cheia direto da tela inicial para registrar estudos mais rápido.
                  </p>
                  <div className="mt-2.5 flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={installing}
                      onClick={() => void handleInstallClick()}
                      className="btn btn-sm btn-primary"
                    >
                      <Download className="h-3.5 w-3.5" aria-hidden="true" />
                      {installing ? "Instalando..." : "Instalar app"}
                    </button>
                    <button
                      type="button"
                      onClick={handleDismiss}
                      className="btn btn-sm btn-shell"
                    >
                      Agora não
                    </button>
                  </div>
                </>
              ) : (
                <p className="mt-1 flex flex-wrap items-center gap-1 text-xs leading-relaxed text-slate-300">
                  <Smartphone className="inline h-3.5 w-3.5 shrink-0 text-accent-soft" aria-hidden="true" />
                  <span>
                    No Safari, toque em{" "}
                    <strong className="inline-flex items-center gap-1 font-semibold text-white">
                      <Share className="h-3 w-3" aria-hidden="true" /> Compartilhar
                    </strong>{" "}
                    e depois em{" "}
                    <strong className="font-semibold text-white">Adicionar à Tela de Início</strong>.
                  </span>
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={handleDismiss}
              aria-label="Fechar aviso de instalação"
              className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-lg text-slate-300 hover:bg-shell-raised hover:text-white sm:min-h-9 sm:min-w-9"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </aside>
      )}
    </>
  );
}
