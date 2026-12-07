/// <reference lib="webworker" />
// The service worker: makes the app installable and usable offline (docs/plan/16-pwa.md).
// Built to sw.js at the site root by scripts/vitePluginPwa.ts, which replaces __PRECACHE__ with
// this build's id and files. Type-checked with tsconfig.sw.json (WebWorker types).
import { BUILDS_CACHE, CACHE_PREFIX, cacheNames, contentKey, keptBuilds, strategyFor } from './swRoutes';

declare const self: ServiceWorkerGlobalScope;
declare const __PRECACHE__: { build: string; files: string[] };

const { build, files } = __PRECACHE__;
const CACHES = cacheNames(build);
const scope = new URL(self.registration.scope);
const INDEX = new URL('index.html', scope).href;
const URLS = new Set(files.map((f) => new URL(f, scope).href));

self.addEventListener('install', (event) => {
  // Fresh copies, not the browser's HTTP cache. Then the new version takes over at once: pages loaded
  // from now on get it, and pages still open on the old one are told to reload (src/pwa/pwa.ts).
  event.waitUntil(
    caches
      .open(CACHES.precache)
      .then((cache) => cache.addAll(files.map((f) => new Request(new URL(f, scope), { cache: 'reload' }))))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      // The previous build's files stay too: pages still open on it load their lazy chunks from there.
      const meta = await caches.open(BUILDS_CACHE);
      const keys = await caches.keys();
      const saved = (await (await meta.match('builds'))?.json().catch(() => undefined)) as unknown;
      const builds = keptBuilds(saved, keys, build);
      await meta.put('builds', new Response(JSON.stringify(builds)));
      const keep = new Set([BUILDS_CACHE, ...builds.flatMap((b) => Object.values(cacheNames(b)))]);
      await Promise.all(keys.filter((k) => k.startsWith(CACHE_PREFIX) && !keep.has(k)).map((k) => caches.delete(k)));
      // Control pages that are already open, so the first visit works offline afterwards.
      await self.clients.claim();
    })(),
  );
});

self.addEventListener('message', (event) => {
  const data = event.data as { type?: unknown; url?: unknown } | null;
  // Whether a page runs this build: is its entry script one of this build's files?
  if (data?.type === 'HAS_FILE') event.ports[0]?.postMessage(typeof data.url === 'string' && URLS.has(data.url));
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  switch (strategyFor(url, event.request, scope)) {
    case 'asset':
      event.respondWith(asset(event.request));
      break;
    case 'content':
      event.respondWith(content(event.request, url));
      break;
    case 'navigate':
      event.respondWith(navigate(event.request));
      break;
    case 'bypass':
      break;
  }
});

// Our files are the same for every origin: a `Vary: Origin` header (some servers send it) mustn't
// keep the `crossorigin` script requests from index.html from matching the cached copies.
const MATCH = { ignoreVary: true };

async function asset(request: Request): Promise<Response> {
  const cached = await caches.match(request, MATCH);
  if (cached) return cached;
  const response = await fetch(request);
  if (response.ok) {
    const copy = response.clone();
    void caches.open(CACHES.assets).then((cache) => cache.put(request, copy));
  }
  return response;
}

async function content(request: Request, url: URL): Promise<Response> {
  const key = contentKey(url);
  try {
    const response = await fetch(request);
    if (response.ok) {
      const copy = response.clone();
      await caches.open(CACHES.content).then((cache) => cache.put(key, copy));
    }
    return response;
  } catch (err) {
    const cached = await caches.match(key, { ...MATCH, cacheName: CACHES.content });
    if (cached) return cached;
    throw err;
  }
}

async function navigate(request: Request): Promise<Response> {
  try {
    // Asks the server whether index.html changed, rather than taking the browser's HTTP cache copy
    // (GitHub Pages lets it be kept for 10 minutes): a reload always gets the newest version.
    return await fetch(new Request(request, { cache: 'no-cache' }));
  } catch (err) {
    const cached = await caches.match(INDEX, { ...MATCH, cacheName: CACHES.precache });
    if (cached) return cached;
    throw err;
  }
}
