# Step 24 — Instructor-promoted student quizzes

Goal: a good quiz a student built can become library content without retyping it.

## Scope

- A student shares their quiz as a link (step 5) and sends it to an instructor; the share dialog says so.
- An instructor opening the link gets "Add to the library…": the library quiz editor with the student's quiz, which publishes a pull request like any new quiz.
- The quiz starts hidden, so it reaches students only once an instructor shares it with a batch or makes it public; the student isn't named in the public repository.

## As built

- `SharedQuizPage` shows "Add to the library…" to instructors (`InstructorOnly`); it opens `/quizzes/repo/new` with the source and `promoted: true` in the route state (as "Publish to the library" already did for an instructor's own quizzes).
- The editor (`target.promoted`) sets `visibility: hidden` and empties `authors` (a link can claim any GitHub login; on publishing, the instructor is added as usual), shows a notice to check the questions, answers, courses and topics, and adds "Started from a quiz a student shared as a link." to the pull request's changes. The id follows the title like any new library quiz.
- No new data is stored: the link carries the quiz.

Covered by `tests/e2e/quizzes.spec.ts` (a shared link claiming public visibility and another author is published hidden, with only the instructor as author).

## Acceptance

- An instructor opens a student's share link, adds it to the library and opens a pull request with one new quiz file, hidden, authored by the instructor.
