# Step 1 — Foundation

Goal: an empty but deployable app with the shell, design system, i18n and the section registry, so every later step only adds sections.

## Scope

- **Scaffold**: Vite + React + TypeScript (strict), ESLint (typescript-eslint, react-hooks, `no-restricted-imports` for the boundaries in [architecture.md](../architecture.md#rules-that-apply-everywhere)), Vitest with jsdom, Playwright. `package.json` scripts: `dev`, `build`, `preview`, `lint`, `typecheck`, `test`, `test:e2e`. (No Prettier: the escape rooms don't use it either.)
- **Base path**: `vite.config.ts` reads `VITE_BASE` (default `/`); the deploy workflow sets it to `/${{ github.event.repository.name }}/`, so the repo owner and name can change without code changes.
- **Routing**: React Router in hash mode. Routes come from the section registry.
- **Section registry** (`src/app/sections.ts`): each section exports `{ id, routes, nav: { icon, labelKey, order, roles }, contentTypes?, progressPercent?, dashboardColumns?, todayItems? }`. Start with placeholder sections (Home, Quizzes, Flashcards, Warmups, Material) that render "coming soon".
- **Shell**: top bar (logo, search box placeholder, language switch, theme switch, account menu placeholder), side navigation on desktop, bottom navigation on phones, content area. Responsive down to 360 px. Keyboard navigable with visible focus.
- **Design system** (`src/ui/`): CSS custom properties for colour, spacing, radius, type scale, shadows; light and dark themes (system default, user override stored as `ph.theme`); course colours from `content/courses.yml` later. Components: Button, IconButton, Card, Tag/Chip, Dialog, Tabs, ProgressBar, ProgressRing, EmptyState, Toast, Markdown view (markdown-it with code highlighting, sanitised), Skeleton loader. A `/#/dev/ui` gallery route in dev builds.
- **i18n**: i18next with `en.json` and `de.json`, language detection from the browser with override (`ph.lang`), a Vitest test for key parity.
- **CI/CD**: `.github/workflows/ci.yml` (lint, typecheck, unit tests, build on PRs) and `deploy.yml` (same, then deploy to Pages on push to `main`; Pages source "GitHub Actions"). Firebase rules deployment is added in step 3.
- **Brand**: working name "PracticeHub", simple SVG logo and favicon.

## Acceptance

- `npm run build` produces a site that runs under any base path; the deployed placeholder loads on GitHub Pages.
- Switching language and theme works and persists.
- Adding a dummy section in one folder plus one registry line makes it appear in the navigation with its route (covered by a unit test).
- `npm test` includes the i18n parity test; `npm run test:e2e` opens the app and navigates between sections.

## After this step

Update [CLAUDE.md](../../CLAUDE.md) with the real commands.
