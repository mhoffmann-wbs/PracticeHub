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

/** Which builds the service worker keeps (in this cache, as a JSON list, oldest first). */
export const BUILDS_CACHE = 'ph-builds';

/**
 * The builds whose caches stay when `build` takes over: it and the one before, which pages that are
 * still open may need. Without a saved list (the first version that keeps one), every build with
 * a precache stays until the next update.
 */
export function keptBuilds(saved: unknown, cacheKeys: readonly string[], build: string): string[] {
  const before = Array.isArray(saved)
    ? saved.filter((b): b is string => typeof b === 'string' && b !== build).slice(-1)
    : cacheKeys.flatMap((k) => (k.startsWith('ph-precache-') && k !== `ph-precache-${build}` ? [k.slice('ph-precache-'.length)] : []));
  return [...before, build];
}
