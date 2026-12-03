// How the service worker handles a request (src/pwa/sw.ts). Kept pure so it can be unit-tested;
// only the service worker imports it (anything shared with the app would turn sw.js into a module
// with imports, which the build refuses).

export type Strategy =
  /** Built files and public files: from the caches, else the network (then cached). Names change with content. */
  | 'asset'
  /** Content JSON (catalog, items, answer keys) and pack and quiz images: the network, else the last copy of that file. */
  | 'content'
  /** A page load: the network, else the cached index.html (hash routing, so it's the only page). */
  | 'navigate'
  /** Not ours to cache: other sites (Firebase, GitHub, CDNs), datasets, anything but GET. */
  | 'bypass';

export function strategyFor(url: URL, request: { method: string; mode: string }, scope: URL): Strategy {
  if (request.method !== 'GET' || url.origin !== scope.origin || !url.pathname.startsWith(scope.pathname)) return 'bypass';
  if (request.mode === 'navigate') return 'navigate';
  const path = url.pathname.slice(scope.pathname.length);
  if (/^content\/(cards|quiz)\/[^/]+\/images\/[^/]+$/.test(path)) return 'content';
  if (path.startsWith('content/')) return path.endsWith('.json') && !path.startsWith('content/datasets/') ? 'content' : 'bypass';
  if (path.startsWith('assets/') || path.startsWith('icons/') || path === 'favicon.svg' || path === 'manifest.webmanifest') return 'asset';
  return 'bypass';
}

/** One cached copy per content file, whatever its `?v=`: the newest one fetched. */
export const contentKey = (url: URL) => `${url.origin}${url.pathname}`;

export const CACHE_PREFIX = 'ph-';
/** Content survives app updates; precache and runtime assets belong to one build. */
export const cacheNames = (build: string) => ({ precache: `ph-precache-${build}`, assets: `ph-assets-${build}`, content: 'ph-content' });
