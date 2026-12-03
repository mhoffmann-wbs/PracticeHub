# Step 34 — Images in quizzes

Goal: quiz questions and slides can show diagrams and screenshots that live in the repository with the quiz, like flashcard packs since [step 21](21-flashcard-images.md).

## Scope

- A folder per quiz, `content/quizzes/images/<quiz id>/`; the quiz links its images relatively (`![alt](images/x.png)`) in the intro, question text, options, ranking items, scale labels and explanations.
- The content build checks and publishes them; the app shows them wherever a quiz is shown: self-paced and timed play, the review of an attempt, live sessions (students, host controls, presenter) and live results.
- The library quiz editor uploads and removes images and publishes them in the pull request.

## As built

- **Format and checks** (`src/content/quiz/images.ts`): the same rules as pack images (PNG, JPG, GIF, WebP or SVG, lowercase names, at most 1 MB each), now shared in `src/content/images.ts` (`checkImages`, also used by `checkPackImages`). A missing image the quiz links is an error (the quiz stays out of the catalog), an unused one a warning, and a folder whose name is no quiz's id a warning. The `quiz` type groups the files under `quizzes/images/<id>/`, returns them as `BuiltItem.assets` (published at `content/quiz/<id>/images/<name>`) and lists the names in `QuizItem.images` (`splitQuiz` takes them; answers stay in the key file).
- **Showing them**: `quizImages(item)` (`src/sections/quizzes/images.ts`) resolves the names to their published URLs, one stable function per item. Instead of passing it to every `Markdown` and `InlineMarkdown` (title, body, options, rank items, explanations, charts), the pages that load a quiz provide it through the `MarkdownImages` context (`src/ui/Markdown.tsx`); an explicit `images` prop still wins. Providers: `CatalogQuizPage` (self-paced and timed), `AttemptPage`, `StudentLivePage`, `HostFrame` (host and presenter), `LiveResultsPage`. Students' own quizzes have no image folder (images by URL only).
- **Offline**: `strategyFor` treats `content/quiz/<id>/images/*` like content JSON, so an opened quiz keeps its images offline; quizzes aren't warmed in advance (unlike flashcard packs).
- **Editor** (library quizzes only): the pack editor's Images panel moved to `src/publish/ImagesPanel.tsx` (`useEditImages`, `ImagesPanel`, `imageChanges`, `useImagesOnMain`) and is used by both editors. Editing loads the names of the quiz's images on main (`github.listFiles`); publishing validates the quiz together with its images (`validateContentFiles`), adds new images as base64 blobs and deletes removed ones; the pull request names them.

Covered by `src/content/quiz/images.test.ts` (build, checks, item JSON, round trip), `src/sections/quizzes/images.test.tsx` (resolver, context), `src/pwa/swRoutes.test.ts`, and `tests/e2e/quizzes.spec.ts` / `publishing.spec.ts` (an SVG in the fixture quiz `uml-clustering`: shown in play, added in the editor and published).

## Acceptance

- A question linking `images/clusters.svg` shows the image in self-paced play and in a live session.
- An instructor adds an image in the quiz editor; the pull request contains the image and the quiz file. A link to an image the quiz doesn't have is refused before publishing.
