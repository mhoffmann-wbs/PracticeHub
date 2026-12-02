# Step 22 — Anki export of flashcard packs

Goal: students who already use Anki can take a pack there, with its structure and images, and get updates by exporting again.

## Scope

- "Export for Anki" on every pack page (library and own packs): an `.apkg` file.
- One deck per subtopic under `PracticeHub::<pack>` (and the subtopic's group, if any); topics as tags; card Markdown rendered to HTML; pack images as Anki media.
- Exporting again and importing gives the same notes (stable guids), so Anki updates them and keeps its review history.
- Review state isn't exported: cards start new in Anki.

## As built

- **Notes** (`src/sections/flashcards/anki.tsx`, `ankiPackage`): front and back through `renderMarkdown` (as in the app; images in the pack's `images/` become media named `<pack>-<name>`, since Anki's media folder is shared by all decks; images by URL stay links). Deck parts with `::` are flattened to `:` so titles don't nest by accident. Guid: from `practicehub:<content key>:<card id>`.
- **Package** (`src/runners/ankiCore.ts`, Node-safe, built in the SQL worker with sql.js: `sqlRunner.anki`): `collection.anki2` in Anki's legacy schema 11 (which current and old Anki versions import), a note type "PracticeHub <pack>" with Front and Back and one card template, decks with stable ids (parents included), notes with Anki's sort field and checksum (a small synchronous SHA-1), new cards in note order; zipped with the `media` map and the numbered media files.
- **UI**: the button sits next to "Download pack"; it shows "Exporting…" while the worker builds, and a toast when it fails.

Covered by `scripts/anki.test.ts` (SHA-1 against Node's, ids, the collection's tables, decks, note type, notes, cards and media read back with sql.js), `src/sections/flashcards/anki.test.ts` and `tests/e2e/flashcards.spec.ts` (the downloaded `.apkg` opened and checked). Not tested against Anki itself in CI.

## Acceptance

- Exporting the SQL basics pack gives `sql-basics.apkg` with 4 notes in `PracticeHub::SQL basics::Queries::Filtering rows` and `…::Grouping`, and the pack's image as media.
