# Step 26 — Reports closed when their pull request is merged

Goal: instructors don't have to come back to the inbox to mark a report fixed after the fix is merged.

## Scope

- Publishing from a report ("Open in editor") links the reports to the pull request.
- Once it is merged, the reports become "fixed" with a reply the student sees; a pull request closed without merging leaves them open.
- No server (Spark plan, no Cloud Functions): the check runs in an instructor's browser.

## As built

- **Link**: `reports/{id}.pull` (a positive integer or null; old reports have none). After a pull request is created with `?reports=` in the editor's URL, `PublishDialog` calls `linkReportsToPull` (one batch). The rules let instructors change `pull` together with `status`, `reply` and `updatedAt`, nothing else. The student's notification count doesn't change (the report is still unanswered); "Your reports" and the inbox show "Fix in review: pull request #N", linked to GitHub.
- **Check**: the inbox's open tab collects the pull requests open reports wait for (`waitingOnPulls`) and, with GitHub connected, asks GitHub once per visit and pull request (`github.pullState`). Merged: `settlePull` marks the reports fixed and adds "Fixed in the library (pull request #N)" where there was no reply yet (in the instructor's language). Closed unmerged: `pull` is cleared. Without GitHub connected, the inbox says how many pull requests wait and offers to connect.
- Any instructor's visit does it, so a fix merged on GitHub is reflected the next time someone opens the inbox, not instantly.

Covered by `tests/rules/reports.rules.test.ts` (`pull` by instructors only, integers above 0 or null), `src/data/reportModel.test.ts` and `tests/e2e/reports.spec.ts` (a report on a material page, a pull request from its editor, "Fix in review", merged on the fake GitHub, closed with the reply on the next inbox visit, and the student told).

## Acceptance

- A student reports a problem; the instructor publishes a fix from the report; after the pull request is merged, the next inbox visit marks the report fixed and the student sees the answer.
