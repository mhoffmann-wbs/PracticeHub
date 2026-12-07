# Step 16 — Installable app with offline flashcards

Goal: students install PracticeHub on their phone or laptop and study flashcards without a connection; progress made offline is saved when they're back online.

## Starting point

- The catalog already has a copy in the browser (`ph.catalog`), so lists show offline.
- Firestore runs with its persistent local cache: reads come from it offline and writes wait until the connection is back.
- Card review states have their own browser copy (`ph.cardCache.*`, `useCachedDetails`), and students' own packs live entirely in the browser.
- What's missing is the app itself (HTML, JavaScript, CSS) and the content files when there's no network, plus the install metadata.

## Scope

- **Manifest** (`public/manifest.webmanifest`): name, short name, relative `start_url` and `scope` (the site lives under `/<repo>/`), standalone display, theme and background colours, icons (192, 512, maskable 512, Apple touch icon 180) rendered once from the favicon by `scripts/icons.ts`.
- **Service worker** (`src/pwa/sw.ts`, built to `sw.js` at the site root by a small Vite plugin, `scripts/vitePluginPwa.ts`, which writes the precache list into it):
  - Precache, per build: `index.html`, the manifest and icons, and the JavaScript and CSS of the shell, Today, flashcards and the data layer (found from the bundle's module graph, so it follows code changes). The optional large parts (sql.js, xlsx, the warmup editor, Trystero) are not precached.
  - Other built assets: cache first (their names change with their content), cached the first time a page uses them.
  - Content JSON (`content/**/*.json`, catalog included): network first, falling back to the last copy (any `?v=`), so content opened once works offline. Datasets, Firebase, GitHub and CDNs: never cached.
  - Navigation: network first, falling back to the precached `index.html`.
  - A new version takes over as soon as it's installed; pages still open on the old one show the update banner. Caches older than the previous build are deleted on activation. (Originally the new version waited for the banner's "Reload", but a reload then still showed the old version, from the browser's HTTP cache.)
- **Offline flashcards**: once the service worker controls the page, the app fetches every library pack in the catalog in the background (about 220 kB today), so all packs can be studied offline, not just those opened before.
- **UI** (light, in the shell, no Firebase): an offline banner ("You're offline…"), an update banner ("A new version is available · Reload"), and an "App" section on the profile page with "Install PracticeHub" (the browser's prompt where there is one, instructions for iOS Safari otherwise) and whether flashcards are ready offline.
- The service worker registers only in production builds; the dev server and unit tests never see it.

## Acceptance

- The built site is installable (manifest and service worker valid).
- A student who opened the app once can, with the network off, reload it, open a flashcard pack they never opened and study it; their ratings are saved when the network is back.
- A new deploy shows the update banner instead of switching versions under the user.

## As built

- **Manifest** `public/manifest.webmanifest` (id, start URL and scope `./`, standalone, brand theme colour) and icons in `public/icons/` (192, 512, maskable 512 with a safe zone, Apple touch icon 180), rendered from the favicon by `node scripts/icons.ts` with Playwright's Chromium. `index.html` links them and sets the browser colour for light and dark.
- **Service worker** as planned: `src/pwa/sw.ts` with the routing in `src/pwa/swRoutes.ts` (pure, unit-tested), built by `scripts/vitePluginPwa.ts` (`precacheFiles` unit-tested). The precache list comes from `PRECACHE_MODULES`: the shell, catalog, data layer and UI, Today parts, home, account and flashcards, with their static imports and CSS: 118 files, 1.9 MB today. Matching ignores `Vary`, because servers that send `Vary: Origin` (Vite's preview, for one) would otherwise miss the `crossorigin` script requests from `index.html`; the e2e test caught it as a blank page offline.
- **Warming**: once the worker controls the page, `pwa.ts` fetches the catalog and every flashcard pack, once per catalog version and only online.
- **UI**: the offline and update banners above every page (`PwaBanners`), and the "App" card on the profile page (`AppCard`): install button where the browser offers its prompt, instructions for iOS Safari or other browsers otherwise, "Installed" in the app, and how many packs are ready offline.
- The worker registers in production builds only. E2E tests block service workers, except the PWA spec.

## Acceptance (as tested)

`tests/e2e/pwa.spec.ts` (desktop and phone) checks the manifest, waits for the worker to take over and the profile to report the pack ready offline, then cuts the network, reloads, opens the flashcard pack it never opened, studies a card, comes back online and waits until the rating is in Firestore (read with admin access, so it isn't the browser's own copy). The update flow was checked by hand against a served build: changing the deployed `sw.js` showed the update banner, "Reload" switched to the new version, and the old precache was deleted. Unit tests cover the routing and the precache selection.

## Limits

- Signing in needs a connection the first time on a device; after that the app starts offline with the account it remembers.
- Pages other than the shell, Today and flashcards work offline only after they were opened once with this version (their code is cached on first use); quizzes, material and warmups load their content only if it was opened before. Python warmups need Pyodide from its CDN and never work offline.
- Safari may delete a site's stored data after weeks without use, unless the app is installed to the home screen.
