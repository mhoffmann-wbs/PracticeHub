# Step 20 — Badge celebration

Goal: a badge earned while practising is celebrated right away, on whatever page the student is, not only noticed later on Today or the profile.

## Scope

- A short celebration (the badge's icon, name and description, a burst of confetti) when a badge is earned, on any page.
- Each badge is celebrated once; badges stored as earned before the page loaded aren't celebrated again.
- No motion for people who prefer reduced motion; nothing when streaks, XP and badges are hidden on the device.

## As built

- **Where**: the home section's `banner` (`CelebrationBanner`, light: only the session) mounts `BadgeCelebration` lazily once someone is signed in (keyed by uid). It evaluates the badge rules on the shared progress summary (`useEarnedBadges`, as Today and the profile do), so a badge shows up as soon as the practice that earns it is written (submitting a quiz flushes it at once).
- **What counts as new** (`toCelebrate`, `src/sections/home/celebration.ts`): earned now (stored or met) and not stored when the page loaded, and not celebrated yet on this page. A badge met but never stored (e.g. a new badge in `badges.yml`) is celebrated the next time the app opens. Several new badges show one after another.
- **Saving**: newly met badges are saved once per browser session, whichever view notices them first (a module-level set in `game.tsx`; a failed save is retried on the next change).
- **UI**: `Celebration` in `src/ui/` (in the gallery): a card at the bottom of the screen with `role="status"`, closed with its button, Escape or after 8 s; confetti only without `prefers-reduced-motion`. "See all your badges" links to the profile (not for guests, who have none).

Covered by `src/sections/home/celebration.test.ts` and `tests/e2e/quizzes.spec.ts` (the first finished quiz).

## Acceptance

- Finishing a first quiz shows "Badge earned: First quiz" on the result page; dismissing it closes it, and it doesn't come back on reload.
