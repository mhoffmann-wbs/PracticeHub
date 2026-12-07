# Step 39 — Public live sessions

Goal: an instructor runs a live quiz for people outside any batch (an info event, a workshop, a guest lecture): anyone with the link or QR code joins from their phone under an alias, without an account.

Only live sessions are public. Self-paced and timed quizzes still need an account or a guest in a batch (step 17): without a batch there is nobody to show results to and nothing to follow up on.

## Scope

- **Starting**: the host ticks "Public: anyone with the link can join" when starting a live session. A public session may have no batches, or batches as well (members are recognised as usual).
- **Joining**: the session's link (`liveJoinUrl`, already shown as a QR code on the host and presenter screens) opens a join page that needs no sign-in (`PUBLIC_ROUTE`): enter an alias, and the browser signs in anonymously (or reuses an existing session). Batch members who are signed in join as themselves.
- **During the session**: questions, answers, leaderboard, reactions and Q&A as usual. Teams and game modes work as they do for batches.
- **Voice, video and chat**: switched off for everyone at the start of a public session, the host's own camera and microphone included; the host turns them on when and if they want (the host's controls as in steps 15 and 25).
- **Moderation** (new, useful for batch sessions too): the host can remove a participant and rename an alias (inappropriate names).
- **Results**: the host sees the results and can export them as CSV as today. Public participants get no history (they have no account); batch members in the session get their attempts as usual.
- **Cleanup**: ending or deleting the session deletes the public participants' documents; their anonymous users are left for Firebase to expire (Auth has no client-side bulk delete).

## Design

- **Session**: `public: true` on `live/{id}`; `batchIds` may then be empty (the rules allow `size() >= 0` only with `public`).
- **Rules**: an anonymous user may create their own participant document in a public session that is not ended, with an alias (length and character checks); responses, reactions and Q&A for public participants are checked like members'. A public participant can read the session and its public results, nothing else (no batches, no content access). New rules get tests in `tests/rules/` (create, alias, after end, other sessions, no attempt writes).
- **Host scoring**: `hostScoring` writes attempts only for participants with an account in one of the session's batches; public participants get scores in the session only.
- **A/V**: public sessions start with `avOff` (or the host's A/V disabled) until the host enables it; Trystero rooms stay keyed by `avSecret`, so nobody without the session can join them.
- **Data**: nothing about public participants goes into summaries, the dashboard or `exportMyData`.
- Guide pages: instructors (running a public session), students (joining from a link without an account), in both languages.

## Acceptance

- A visitor without an account opens the join link, enters an alias and answers questions; the host sees the answers and the leaderboard.
- Camera and microphone are off for the host and everyone when the public session starts; the host can turn them on.
- The host removes a participant, who can no longer answer.
- After the session ends, public participants' documents are gone; batch members in the same session have their attempts in their history.
