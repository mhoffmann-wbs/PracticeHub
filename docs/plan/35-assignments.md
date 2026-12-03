# Step 35 — Assignments: text and file submissions, rating, sending back, groups and peer review

Goal: an instructor gives a batch a task ("reply to this text within 2 days", "upload your notebook for this task today"). Students answer with text, files or both; the instructor reads the answer, opens the files in the app, rates it **Correct/Complete**, **Partial** or **Wrong/Missing**, and can send it back with feedback. Assignments can be optional, handed in by groups and reviewed by peers. Automatic Python and SQL checks on submissions come in [step 36](#step-36--automatic-checks-later).

## Decisions (agreed December 2026)

| Topic | Decision |
|---|---|
| Name | Called **tasks** in code and Firestore (`batches/{batchId}/tasks`), because `assignments` already means shared content and timed quizzes (`src/data/assignmentModel.ts`). The UI calls them "Assignments" / "Aufgaben"; the old "Assigned to you" list of shared content is now "Shared with you" ("Für dich freigegeben") |
| Where tasks live | Created in the app, stored in Firestore, one batch each. They aren't content files, so prompts and step 36's hidden tests stay out of the public repo. "Copy to batch" makes them reusable |
| Files | Stored in Firestore (no Cloud Storage on the Spark plan): all files of a round zipped with fflate into **one document of at most 1,000,000 bytes** (the rules check the size). Up to 10 files. Accepted: `.py`, `.sql`, `.ipynb`, `.csv`, `.md`, `.txt`, `.json`, PNG/JPG; each task can narrow the list |
| Due dates | One fixed due date per task. Late submissions are accepted and marked late. Sending a task back sets a new due date for that student |
| Editing | Students can replace their submission as often as they like until it is rated. Earlier versions within a round aren't kept |
| Rating visibility | Set per task ("Show the rating to students"). Feedback is always shown. A hidden rating is stored where students can't read it (rules can't hide single fields) |
| Optional | A task can be optional: students may hand it in but needn't; it is never late or missing and doesn't count on the badge (Today lists it under "New") |
| Groups | A task can take group submissions: the instructor makes random groups or assigns students by hand; one submission per group (keyed by the group id), every member can change it, the rating counts for all |
| Peer review | 0–3 reviews per student. The owner hands them out once submissions are in; only students who handed in take part, never reviewing their own; reviews are anonymous to students, named for instructors |
| Guests | They can't submit. The task page shows clearly that guests can't hand in assignments and should contact their instructor; the form is disabled |
| Who reviews | Each task has **owners**: the instructor who created it plus any instructors they add. Only owners see the task in their review inbox and its count on the nav badge, and only owners can rate or edit it. Every instructor can still *read* submissions (dashboard; the same as all student data today) |
| Notifications | In the app only (nav badge, inbox, Today). Push or email would need a server |
| Automatic checks | Later (step 36), run in the reviewing instructor's browser so the tests stay hidden; results only for instructors |

## Lifecycle

```
            submit / replace            rate (Complete | Partial | Missing)
 open  ───────────────────►  submitted  ─────────────────────────────►  rated
  ▲ (no submission yet:          ▲                                        │
  │  instructor can still        │ submit / replace                       │ send back
  │  rate it Missing)            │                                        ▼
  └──────────────────────── reopened (round n+1, feedback, new due date) ◄┘
```

- **Rated** is final unless the task is sent back; a Partial rating can stay final.
- Sending back keeps the earlier round: its text, file list, rating and feedback move to a read-only round document, so students and instructors see the history.
- Late is derived from `submittedAt` versus the due date that applies to the student (`dueAt`, or the new date after sending back). It is shown, not enforced.

## As built

- **Model** (`src/data/taskModel.ts`, pure, tested in `taskModel.test.ts`): `Task`, `Submission`, `SubmissionRound`, `PeerReview`; `submissionIdFor` (uid, or the student's group), `dueFor` (the personal date while sent back), `isLate` (never for optional tasks), `canEdit` (until rated), `toDoCount` (required tasks and peer reviews, the students' badge), `sortForStudent`, `accepts` (file types), `assignPeerReviews` (seeded shuffle, each member of a submission gets `count` other submissions, each reviewed equally often) and `makeGroups`.
- **Firestore** (`src/data/tasks.ts`; paths and rules in [architecture.md](../architecture.md#firebase-data-model)): `batches/{b}/tasks/{t}` with `files/starter`, `private/ratings`, `peers/{uid}` and `submissions/{subId}` with `files/r{round}`, `rounds/{n}` and `peerReviews/{uid}`; `instructors/{uid}` for choosing reviewers. Collection-group indexes on `tasks.owners`, `submissions.members`, `submissions.status`, `peers.uid`, `peerReviews.uid`. Rules tests in `tests/rules/tasks.rules.test.ts`.
- **Files** (`src/data/taskFiles.ts`): `zipFiles` (level 9, throws `TooLargeError` above the limit, checked in the form before sending), `unzipFiles`, `cleanFileName`. The form keeps the current round's files until the student changes them, then loads and re-zips the set.
- **Session**: `tasks`, `submissions`, `peerReviews`, `peerWritten` for students; `toReview` for instructors (their tasks × all submissions waiting). Instructors register their name in `instructors/` when the role is confirmed.
- **Section** `src/sections/tasks/` (route `/assignments`, nav order 45 with `TasksBadge`): `TasksPage` (students: peer reviews to write and the sorted list, guests get a notice; instructors: tabs To review / My assignments / All), `TaskPage` (students: task, resources, starter file, feedback, answer form with Markdown preview and drag and drop, peer feedback, earlier rounds; instructors get `TaskAdmin`: roster per student or group with status, late, rating, filter, CSV export, publish/archive/delete draft, copy to batch, hand out peer reviews), `TaskEditorPage` (all settings, groups editor, reviewers from `instructors/`), `ReviewPage` (answer with `FileViewer`, peer reviews with names, rating, feedback, save or send back with a new due date, previous/next, jumps to the next waiting submission), `PeerReviewPage`, `today.ts`, `batchParts.tsx`.
- **New `Section` hook** `batchParts` (`BatchParts` in `src/app/dashboard.ts`, rendered by `src/sections/batches/SectionPanels.tsx`): an Assignments card on the batch overview (counts handed in and waiting) and on each student's page (status and rating). Not a column of the students × items table: tasks aren't catalog items. `TodayItem.icon` lets non-catalog items bring their own icon.
- **Limits**: a submission keeps the members it was created with, so a student moved into a group after that group handed in can't change its submission (the rules compare `members`); editing groups is meant for before the first submission.
- **Account**: `exportMyData` and `deleteMyAccount` include submissions, files, rounds and peer reviews (`mySubmissionData`); group submissions stay with the group on deletion. The privacy page mentions submissions and peer reviews.
- **Guide**: `students/assignments` and `instructors/assignments` in both languages, with the examples `task-list` and `task-rating`.
- Covered by `src/data/taskModel.test.ts`, `tests/rules/tasks.rules.test.ts` and `tests/e2e/tasks.spec.ts` (create and publish, hand in text and a file, review with the file shown, send back, round 2, rate; desktop and phone).

## Acceptance

- An instructor creates a task with a due date, accepted `.ipynb`, and a co-instructor. The co-instructor sees it in **To review** once a student submits; a third instructor doesn't.
- A student submits text and a notebook, replaces the notebook, and sees *Submitted*. After the due date, a submission is accepted and marked late; an optional task is never late.
- The instructor opens the notebook rendered in the app, rates it Partial with feedback and sends it back with a new date. The student sees the feedback (and the rating only if the task shows ratings), submits round 2, and both rounds are visible.
- Group members share one submission; peer reviewers see only the submissions handed to them and write anonymous comments.
- A guest sees the task and the notice, but can't submit (the rules refuse it too).
- A file set over the cap is refused in the form and by the rules.
- The submissions are part of the student's data export and are deleted with the account.

## Step 36 — Automatic checks (later)

- Owners attach hidden checks to a task: Python asserts (like the warmups' assert checks, with a CSV dataset) or SQL queries against a dataset with expected results. They are stored in `tasks/{t}/private/checks`, readable only by instructors.
- When an owner opens the task page or the inbox, their browser runs the checks on every submission that has none for its current version, in the existing workers (`src/runners/`), and writes the results to `submissions/{uid}/private/checks` (instructors only). The review view shows passed and failed checks next to the file, as a suggestion for the rating.
- Students never see the checks or their results. Public checks that run in the student's browser for instant feedback could be added later as a separate option.
