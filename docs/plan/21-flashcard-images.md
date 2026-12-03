# Step 21 — Images in flashcard packs

Goal: cards can show diagrams and screenshots that live in the repository with the pack, not only images linked from elsewhere.

## Scope

- An `images/` folder in a pack; cards link images relatively (`![alt](images/x.png)`).
- The content build checks and publishes them; the app shows them in study, browse and the editor's preview; they work offline like the pack.
- The editor uploads and removes images and publishes them in the pull request; pack zips include them.

## As built

- **Format and checks** (`src/content/cards/images.ts`, formats and names since step 34 in `src/content/images.ts`): PNG, JPG, GIF, WebP or SVG, lowercase names, at most 1 MB each. A missing image a card or the intro links is an error (the pack stays out of the catalog), an unused one a warning. `readContentFiles` reads image files as bytes (`SourceFile.bytes`); the `cards` type returns them as `BuiltItem.assets`, the build collects them in `BuildResult.assets`, and the Vite plugin serves (dev) or emits them at `content/cards/<id>/images/<name>`. `CardsItem.images` lists the names.
- **Showing them**: `Markdown`/`renderMarkdown` take an `ImageResolver` (passed to markdown-it through `env`); relative image paths go through it, everything else stays. `packImages(item)` resolves a library pack's names to their published URLs (one stable function per item). Images get `loading="lazy"` and are limited to the card's width and 60 % of the screen height.
- **Offline**: `strategyFor` treats `content/cards/<id>/images/*` like content JSON (network, else the cached copy); `warmFlashcards` fetches every pack's images after the pack.
- **Editor** (library packs only): an Images panel lists the pack's images (`github.listFiles`), adds new ones (validated, renamed safely with `imageName`, previewed through object URLs), copies the Markdown line for a card, and removes images. Publishing adds new images as base64 blobs (`FileChange.bytes`) and deletes removed ones; the pull request names them. New images aren't kept in the draft (browser storage is too small); the panel says so.
- **Zips**: "Download pack" includes the images (fetched for library packs); importing a zip keeps them for the library editor (handed over in memory), not for students' own packs, which have no image folder.

Covered by `src/content/cards/cards.test.ts` (build, checks, names, zip), `src/ui/renderMarkdown.test.ts`, `src/publish/github.test.ts`, `src/pwa/swRoutes.test.ts`, and `tests/e2e/flashcards.spec.ts` / `pwa.spec.ts` (an SVG in the fixture pack: shown when browsing, added in the editor and published, available offline).

## Acceptance

- A card linking `images/where.svg` shows the image in study and browse, also offline after the app has warmed its packs.
- An instructor adds an image in the editor; the pull request contains the image and the changed subtopic file. A link to an image the pack doesn't have is refused before publishing.
