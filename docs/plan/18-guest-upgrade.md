# Step 18 — Guest to account

Goal: a guest who decides to create an account keeps what they practised.

## Scope

- "Create an account" for guests: email and password (or GitHub), linked to the anonymous user (`linkWithCredential`), so the uid and the stored live answers and timed attempts stay theirs.
- The guest becomes a member of their batch (member doc with the alias as display name, editable later); the guest doc and alias index are removed.
- Local progress, details, flashcard reviews, attempts and game state are uploaded through the normal progress writes (batched, within the rate limits), then the `ph.guest.*` keys are cleared.
- If the email already has an account: sign in to it instead and merge local progress into it (newer change wins per item and card).

## Acceptance

- A guest with progress on quizzes, flashcards and warmups upgrades; the dashboard shows that progress under their name, and the earlier timed attempt is no longer marked as a guest's.
