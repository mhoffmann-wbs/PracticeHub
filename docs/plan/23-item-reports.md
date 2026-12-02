# Step 23 — Reports on whole items and material pages

Goal: students can report what isn't tied to one question, card or task: a dead link on a material page, a quiz that's out of date, a pack in the wrong course.

## Scope

- "Report a problem with this page" on material pages, quiz pages, library pack pages and warmup pages.
- The report goes through the same dialog, rate limit, inbox and replies as question reports; the inbox marks it as being about the whole page, and "Open in editor" opens the item's editor without selecting anything.

## As built

- **Model**: a whole-item report has `itemId` `*` (`WHOLE_ITEM` in `src/data/reportModel.ts`; no question, card or task id can contain it) and the item's title as excerpt. The rules needed no change (any 1–100 character item id).
- **Button**: `ItemReportButton` (`src/sections/reports/ReportButton.tsx`) is a `ReportButton` with its own label; same conditions (library content, signed in, not a guest). It sits in the header actions of quiz, pack and warmup pages and below the text of material pages.
- **Inbox**: the report shows a "Whole page" tag; `editorLink` leaves out `item` for it, so the editor opens with the report ids only (named in the pull request as before). "Code or dataset doesn't work" became "Code, dataset or link doesn't work".

Covered by `src/data/reportModel.test.ts` and `tests/e2e/reports.spec.ts` (a material page reported, seen in the inbox, opened in its editor).

## Acceptance

- A student reports a material page; the instructor sees it in the inbox as "Whole page" and "Open in editor" opens the page's editor with the report attached to the pull request.
