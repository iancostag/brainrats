const CACHE_VERSION = "brainrats-shell-v24";
const RUNTIME_CACHE = "brainrats-runtime-v24";
const MAX_RUNTIME_ENTRIES = 60;
const SENSITIVE_QUERY_KEYS = ["token", "oauth_code", "code", "state"];
const SHELL_ASSETS = [
  "/",
  "/offline.html",
  "/manifest.webmanifest",
  "/icon-192.png",
  "/icon-512.png",
  "/icon.svg",
  "/logo-icon.jpg",
];

function hasSensitiveParams(url) {
  return SENSITIVE_QUERY_KEYS.some((key) => url.searchParams.has(key));
}

async function matchFromCache(request) {
  const runtime = await caches.open(RUNTIME_CACHE);
  const runtimeHit = await runtime.match(request);
  if (runtimeHit) return runtimeHit;
  const shell = await caches.open(CACHE_VERSION);
  return shell.match(request);
}

async function putInRuntimeCache(key, response) {
  try {
    const cache = await caches.open(RUNTIME_CACHE);
    await cache.put(key, response);
    const keys = await cache.keys();
    if (keys.length > MAX_RUNTIME_ENTRIES) {
      await Promise.all(
        keys.slice(0, keys.length - MAX_RUNTIME_ENTRIES).map((oldKey) => cache.delete(oldKey)),
      );
    }
  } catch {
    // Ignora falhas de cota do Cache Storage.
  }
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_VERSION)
      .then((cache) => cache.addAll(SHELL_ASSETS))
      .catch(() => {}),
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  const validCaches = new Set([CACHE_VERSION, RUNTIME_CACHE]);
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => !validCaches.has(k)).map((k) => caches.delete(k))),
      ),
  );
  self.clients.claim();
});

self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SKIP_WAITING") {
    self.skipWaiting();
  }
});

self.addEventListener("push", (event) => {
  let payload = {
    title: "BrainRats",
    body: "Hora de registrar seu estudo de hoje!",
    url: "/?tab=home",
  };
  if (event.data) {
    try {
      const parsed = event.data.json();
      payload = { ...payload, ...parsed };
    } catch {
      payload.body = event.data.text() || payload.body;
    }
  }
  event.waitUntil(
    self.registration.showNotification(payload.title, {
      body: payload.body,
      icon: "/icon-192.png",
      badge: "/icon-192.png",
      data: { url: payload.url || "/?tab=home" },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const targetUrl = (event.notification.data && event.notification.data.url) || "/?tab=home";
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clientsList) => {
      for (const client of clientsList) {
        if ("focus" in client) {
          client.navigate(targetUrl).catch(() => {});
          return client.focus();
        }
      }
      return self.clients.openWindow(targetUrl);
    }),
  );
});

async function networkFirstNavigation(request, url) {
  try {
    const response = await fetch(request);
    if (response && response.ok && !hasSensitiveParams(url)) {
      const copy = response.clone();
      const cacheKey = new Request(url.pathname);
      void putInRuntimeCache(cacheKey, copy);
    }
    return response;
  } catch {
    const cachedExact = await matchFromCache(url.pathname);
    if (cachedExact) return cachedExact;
    const cachedRoot = await matchFromCache("/");
    if (cachedRoot) return cachedRoot;
    const offlinePage = await matchFromCache("/offline.html");
    if (offlinePage) return offlinePage;
    return new Response("Offline", {
      status: 503,
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  }
}

async function cacheFirstAsset(request) {
  const cached = await matchFromCache(request);
  if (cached && cached.headers.get("cache-control")?.includes("immutable")) {
    return cached;
  }
  try {
    const response = await fetch(request);
    if (
      response &&
      response.ok &&
      response.headers.get("cache-control")?.includes("immutable")
    ) {
      void putInRuntimeCache(request, response.clone());
    }
    return response;
  } catch {
    return cached || Response.error();
  }
}

async function staleWhileRevalidate(request) {
  const cached = await matchFromCache(request);
  const networkPromise = fetch(request)
    .then((response) => {
      if (response && response.ok) {
        void putInRuntimeCache(request, response.clone());
      }
      return response;
    })
    .catch(() => cached);
  return cached || networkPromise;
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin || url.pathname.startsWith("/api/")) return;

  if (request.mode === "navigate") {
    event.respondWith(networkFirstNavigation(request, url));
    return;
  }

  if (hasSensitiveParams(url)) return;

  if (url.pathname.startsWith("/_next/static/")) {
    event.respondWith(cacheFirstAsset(request));
    return;
  }

  if (
    url.pathname.startsWith("/icon") ||
    url.pathname.startsWith("/logo") ||
    url.pathname.startsWith("/badges/") ||
    url.pathname === "/manifest.webmanifest"
  ) {
    event.respondWith(staleWhileRevalidate(request));
    return;
  }

  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response && response.ok) {
          void putInRuntimeCache(request, response.clone());
        }
        return response;
      })
      .catch(async () => (await matchFromCache(request)) || Response.error()),
  );
});
