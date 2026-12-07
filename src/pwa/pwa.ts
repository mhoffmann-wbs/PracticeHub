import { useSyncExternalStore } from 'react';
import { z } from 'zod';
import { catalogStore, contentUrl } from '../catalog/store';
import { itemPath, type Catalog } from '../content/schema';

// The installable app on the page's side: registers the service worker (src/pwa/sw.ts, production
// builds only), keeps offline, update and install state for the banners and the profile page, and
// fetches every flashcard pack once the service worker is in control, so all of them work offline.
// Shell code: no Firebase.

export interface PwaState {
  offline: boolean;
  /** A newer version took over while this page was open: a reload switches to it. */
  updateReady: boolean;
  /** The browser offers its install prompt. */
  canInstall: boolean;
  /** Running as the installed app. */
  installed: boolean;
  /** Bumped when packs were (re)fetched for offline use, so their status is checked again. */
  cacheVersion: number;
}

/** Chromium's install prompt (not in the DOM types). */
interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const standalone = () => window.matchMedia?.('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true;

let state: PwaState = { offline: navigator.onLine === false, updateReady: false, canInstall: false, installed: standalone(), cacheVersion: 0 };
const listeners = new Set<() => void>();
const set = (change: Partial<PwaState>) => {
  state = { ...state, ...change };
  listeners.forEach((l) => l());
};
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export const usePwa = () => useSyncExternalStore(subscribe, () => state);

let installPrompt: BeforeInstallPromptEvent | null = null;
let started = false;

/** Called once from main.tsx. */
export function startPwa(): void {
  if (started) return;
  started = true;
  window.addEventListener('online', () => {
    set({ offline: false });
    warmFlashcards();
  });
  window.addEventListener('offline', () => set({ offline: true }));
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    installPrompt = e as BeforeInstallPromptEvent;
    set({ canInstall: true });
  });
  window.addEventListener('appinstalled', () => {
    installPrompt = null;
    set({ canInstall: false, installed: true });
  });

  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
  const base = import.meta.env.BASE_URL;
  navigator.serviceWorker.register(`${base}sw.js`, { scope: base }).then(
    (reg) => {
      // Open tabs (an installed app) look for a new version when they come back to the front, and
      // every hour; a new one installs and takes over by itself (src/pwa/sw.ts).
      let checked = Date.now();
      const check = () => {
        checked = Date.now();
        void reg.update().catch(() => undefined);
      };
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible' && Date.now() - checked > 300_000) check();
      });
      window.setInterval(check, 3_600_000);
    },
    () => undefined,
  );
  let controlled = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    // A new version took over. Pages loaded just now already run it; older ones offer a reload
    // (not automatic: it would interrupt a quiz, a live session or an editor).
    if (controlled) void runsOldBuild().then((old) => old && set({ updateReady: true }));
    // The first visit: the service worker takes over once it's installed; packs can be fetched then.
    controlled = true;
    warmFlashcards();
  });
  catalogStore.subscribe(warmFlashcards);
  warmFlashcards();
}

/** Whether this page's entry script isn't one of the controlling service worker's files. */
function runsOldBuild(): Promise<boolean> {
  const worker = navigator.serviceWorker.controller;
  const entry = document.querySelector<HTMLScriptElement>('script[type="module"][src]')?.src;
  if (!worker || !entry) return Promise.resolve(false);
  return new Promise((resolve) => {
    const channel = new MessageChannel();
    const timeout = window.setTimeout(() => resolve(false), 5000);
    channel.port1.onmessage = (e) => {
      window.clearTimeout(timeout);
      resolve(e.data === false);
    };
    worker.postMessage({ type: 'HAS_FILE', url: entry }, [channel.port2]);
  });
}

/** Loads the new version. */
export function applyUpdate(): void {
  location.reload();
}

/** Shows the browser's install prompt (where there is one). */
export async function install(): Promise<void> {
  const prompt = installPrompt;
  if (!prompt) return;
  installPrompt = null;
  await prompt.prompt();
  const { outcome } = await prompt.userChoice;
  set({ canInstall: false, installed: outcome === 'accepted' || state.installed });
}

const packImagesSchema = z.object({ images: z.array(z.string()).optional() });
const packUrl = (catalog: Catalog, id: string) => `${contentUrl(itemPath('cards', id))}?v=${catalog.version}`;
let warmedVersion: string | undefined;

/** Fetches the catalog and every flashcard pack with its images through the service worker, which keeps a copy (once per catalog version). */
function warmFlashcards(): void {
  const s = catalogStore.getState();
  if (s.status !== 'ready' || !navigator.serviceWorker?.controller || !navigator.onLine || warmedVersion === s.catalog.version) return;
  const catalog = s.catalog;
  warmedVersion = catalog.version;
  void (async () => {
    // The catalog too (the app keeps its own copy, but the first one may have come before the service worker).
    await fetch(contentUrl('catalog.json'), { cache: 'no-cache' }).catch(() => undefined);
    for (const entry of catalog.entries.filter((e) => e.type === 'cards')) {
      const pack = await fetch(packUrl(catalog, entry.id))
        .then((res) => res.json())
        .catch(() => undefined);
      const images = packImagesSchema.safeParse(pack).data?.images ?? [];
      for (const name of images) await fetch(contentUrl(`cards/${entry.id}/images/${encodeURIComponent(name)}`)).catch(() => undefined);
    }
    set({ cacheVersion: state.cacheVersion + 1 });
  })();
}

/** How many of the catalog's flashcard packs have a copy for offline use (null: this browser has no service worker here). */
export async function offlinePacks(catalog: Catalog): Promise<{ ready: number; total: number } | null> {
  if (!navigator.serviceWorker?.controller || !('caches' in window)) return null;
  const packs = catalog.entries.filter((e) => e.type === 'cards');
  // The service worker keeps one copy per file, without the version (contentKey in swRoutes.ts).
  const hits = await Promise.all(packs.map((e) => caches.match(new URL(contentUrl(itemPath('cards', e.id)), location.href).href, { ignoreVary: true })));
  return { ready: hits.filter(Boolean).length, total: packs.length };
}

export const isIos = () => /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
