# Step 42 — Publishing without write access

Goal: instructors who aren't collaborators on the repository can still publish. The repository lives on a personal GitHub account, which has no teams or organisation-wide permissions, so write access only comes from collaborator invitations. Nobody is invited in advance; people on the instructor list get access the first time they ask.

## Scope

- Connected accounts without write access see the publish form with three choices instead of **Create pull request**, offered each time:
  - **Publish from my fork**: the app forks the repository (once) and opens the pull request from the fork. The `public_repo` scope the app already asks for is enough because the repository is public.
  - **Get access**: the app opens an `Access request: @login` issue. A workflow invites people on the instructor list (`content/instructors.yml` ids, members of `INSTRUCTOR_ORG`) as collaborators and closes the issue; others' requests stay open for the owner. The dialog links to the invitation, checks access every 15 seconds and then publishes directly.
  - **Download as zip**: the changes and a manifest in one file. Someone with write access uploads it on the Publishing page (**Publish a colleague's changes**) to open the pull request, which names the author.
- Collaborators publish as before. Branches left in forks after merging are not cleaned up.

## As built

- `src/publish/github.ts`: `ensureFork()` (`POST /forks` with `default_branch_only`; waits up to about 30 s until the fork's branch exists; `merge-upstream`, ignoring 409/422), `publish(request, { fork })` (git objects and branch in the fork, parent = upstream head; pull request on upstream with `head: "<owner>:<branch>"` and `maintainer_can_modify`), `createIssue()`.
- `src/publish/session.ts`: every connected token gets a client (reads work on the public repository); `canWrite` on the publisher, `recheck()` to check write access again.
- `src/publish/PublishDialog.tsx`: the choices, the fork's progress, the access step (invitation link, polling, "Check now") and the zip step.
- `src/publish/bundle.ts`: `bundleChanges`/`readBundle` (fflate; `practicehub-publish.json` with `version`, `title`, `body`, `branchHint`, `author`, `deletes`; only paths under `content/`, no `..`, at most 200 files and 20 MB; text by extension, other files as bytes). The content itself isn't validated on upload; CI checks the pull request.
- `src/sections/publishing/PublishBundle.tsx`: the upload card, shown only with write access.
- `scripts/collaborators.ts` + `.github/workflows/access-request.yml` (on `issues: opened`, title starting with `Access request:`): the requester comes from `github.event.issue.user` (id and login), never from the issue's text; the job checks out the default branch and runs no user input. `PUT /collaborators/{login}` with `push` through `COLLABORATOR_TOKEN` (fine-grained token of the owner: Administration and Issues write on this repository); 201 = invited, 204 = already a collaborator or invitation pending; both comment with the invitations link and close the issue. Without the token, or for someone not on the list, it only comments.

Covered by `src/publish/github.test.ts` (fork flow, issues), `src/publish/bundle.test.ts`, `scripts/collaborators.test.ts`, and `tests/e2e/publishing.spec.ts` (publishing from a fork; getting access and then publishing directly; a zip uploaded by someone with access).

## Setup (once, by the owner)

Create a fine-grained personal access token for this repository with "Administration: Read and write" and "Issues: Read and write", and save it as the repository secret `COLLABORATOR_TOKEN`. Without it, forks and zips still work, and access requests wait for the owner.

## Limits

- GitHub always requires the invitee to accept the invitation; the app can only link to it.
- Pull requests from forks of first-time contributors may need the owner's approval before CI runs (repository setting under Actions).
- Removing someone from the instructor list doesn't remove them as a collaborator.
