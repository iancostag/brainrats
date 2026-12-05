import { ApiError, createCheckin, type CategorySlug } from "@/lib/api";

export interface QueuedCheckin {
  id: string;
  challengeId: string;
  payload: {
    category_slug: CategorySlug;
    title: string;
    description?: string;
    evidence_url?: string;
    image_url?: string;
    metadata_json: Record<string, unknown>;
    publish_to_all_challenges?: boolean;
  };
  queuedAt: string;
  lastError?: string;
  permanent?: boolean;
}

export const OFFLINE_QUEUE_STORAGE_KEY = "brainrats_offline_checkins_v1";
export const OFFLINE_QUEUE_EVENT = "brainrats:offline-queue-changed";
export const OFFLINE_QUEUE_FLUSHED_EVENT = "brainrats:offline-queue-flushed";

let inFlightFlush: Promise<{ synced: number; remaining: number }> | null = null;

function emitChange(): void {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(OFFLINE_QUEUE_EVENT));
  }
}

export function getOfflineQueue(): QueuedCheckin[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(OFFLINE_QUEUE_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as QueuedCheckin[]) : [];
  } catch {
    return [];
  }
}

function saveOfflineQueue(items: QueuedCheckin[]): void {
  if (typeof window === "undefined") return;
  try {
    if (items.length === 0) {
      window.localStorage.removeItem(OFFLINE_QUEUE_STORAGE_KEY);
    } else {
      window.localStorage.setItem(OFFLINE_QUEUE_STORAGE_KEY, JSON.stringify(items));
    }
  } catch {
    // Ignore storage quota errors.
  }
  emitChange();
}

export function enqueueOfflineCheckin(
  challengeId: string,
  payload: QueuedCheckin["payload"],
): QueuedCheckin {
  const item: QueuedCheckin = {
    id: `offline-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    challengeId,
    payload,
    queuedAt: new Date().toISOString(),
  };
  saveOfflineQueue([...getOfflineQueue(), item]);
  return item;
}

export function removeOfflineCheckin(id: string): void {
  const items = getOfflineQueue();
  const next = items.filter((item) => item.id !== id);
  if (next.length !== items.length) {
    saveOfflineQueue(next);
  }
}

export function clearOfflineQueue(): void {
  saveOfflineQueue([]);
}

export async function flushOfflineQueue(options?: {
  includePermanent?: boolean;
}): Promise<{ synced: number; remaining: number }> {
  if (inFlightFlush) return inFlightFlush;

  const run = async (): Promise<{ synced: number; remaining: number }> => {
    const items = getOfflineQueue();
    if (items.length === 0) return { synced: 0, remaining: 0 };

    const remainingItems: QueuedCheckin[] = [];
    let synced = 0;

    for (const item of items) {
      if (item.permanent && !options?.includePermanent) {
        remainingItems.push(item);
        continue;
      }
      try {
        await createCheckin(item.challengeId, item.payload);
        synced += 1;
      } catch (err) {
        const isPermanentHttpError =
          err instanceof ApiError && err.status >= 400 && err.status < 500;
        const message =
          err instanceof Error ? err.message : "Erro ao reenviar check-in salvo offline.";
        remainingItems.push({
          ...item,
          permanent: isPermanentHttpError,
          lastError: message,
        });
      }
    }

    saveOfflineQueue(remainingItems);
    if (synced > 0 && typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent(OFFLINE_QUEUE_FLUSHED_EVENT, { detail: { synced } }));
    }
    return { synced, remaining: remainingItems.length };
  };

  inFlightFlush = run().finally(() => {
    inFlightFlush = null;
  });
  return inFlightFlush;
}

export function subscribeOfflineQueue(listener: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  window.addEventListener(OFFLINE_QUEUE_EVENT, listener);
  window.addEventListener("storage", listener);
  return () => {
    window.removeEventListener(OFFLINE_QUEUE_EVENT, listener);
    window.removeEventListener("storage", listener);
  };
}
