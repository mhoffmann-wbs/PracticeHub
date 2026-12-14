// Answers access requests from the app (step 42): an issue titled "Access request: …" that someone
// opened from the publish dialog. People on the instructor list (content/instructors.yml or
// members of INSTRUCTOR_ORG) are invited as collaborators with write access and the issue is
// closed; anyone else waits for the owner. Who asks comes from the issue's author in the event,
// never from its text. Run by .github/workflows/access-request.yml:
//   node scripts/collaborators.ts request
// env: GITHUB_REPOSITORY, ISSUE_NUMBER, ISSUE_USER_ID, ISSUE_USER_LOGIN, INSTRUCTOR_ORG (optional),
//      COLLABORATOR_TOKEN (owner's token: Administration and Issues write), ORG_TOKEN (read:org),
//      GITHUB_TOKEN (the workflow's own, for comments when COLLABORATOR_TOKEN isn't set)
import { orgMemberIds, readInstructors } from './rules.ts';

export type GitHubRequest = (method: string, path: string, body?: unknown) => Promise<{ status: number }>;

export interface AccessRequest {
  repo: string;
  issue: number;
  user: { id: string; login: string };
  instructorIds: readonly string[];
  /** The GitHub ids of INSTRUCTOR_ORG's members, when it is set. */
  orgIds?: () => Promise<string[]>;
  /** Calls GitHub with a token that may add collaborators; undefined when none is configured. */
  admin?: GitHubRequest;
  /** Calls GitHub with a token that may comment on and close issues. */
  issues: GitHubRequest;
  log?: (line: string) => void;
}

export type AccessOutcome = 'invited' | 'already' | 'notListed' | 'notConfigured';

export async function handleAccessRequest({ repo, issue, user, instructorIds, orgIds, admin, issues, log = console.log }: AccessRequest): Promise<AccessOutcome> {
  const comment = (body: string) => issues('POST', `/repos/${repo}/issues/${issue}/comments`, { body });
  const close = () => issues('PATCH', `/repos/${repo}/issues/${issue}`, { state: 'closed', state_reason: 'completed' });
  const invitations = `https://github.com/${repo}/invitations`;

  let listed = instructorIds.includes(user.id);
  if (!listed && orgIds) {
    try {
      listed = (await orgIds()).includes(user.id);
    } catch (err) {
      log(`organisation members couldn't be listed: ${err instanceof Error ? err.message : String(err)}`);
    }
  }
  if (!listed) {
    log(`@${user.login} (${user.id}) is not on the instructor list`);
    await comment(`@${user.login} isn't on the instructor list, so the repository owner decides about this request.`);
    return 'notListed';
  }
  if (!admin) {
    log('COLLABORATOR_TOKEN is not set');
    await comment(`@${user.login} is on the instructor list, but automatic access isn't set up (the COLLABORATOR_TOKEN secret is missing). The repository owner will add you by hand.`);
    return 'notConfigured';
  }
  const res = await admin('PUT', `/repos/${repo}/collaborators/${encodeURIComponent(user.login)}`, { permission: 'push' });
  if (res.status === 201) {
    log(`invited @${user.login}`);
    await comment(`Invitation sent. @${user.login}, accept it at ${invitations}; after that, the app publishes your pull requests directly.`);
    await close();
    return 'invited';
  }
  if (res.status === 204) {
    log(`@${user.login} already has access or a pending invitation`);
    await comment(`@${user.login} already has access, or an invitation is waiting at ${invitations}.`);
    await close();
    return 'already';
  }
  throw new Error(`GitHub: inviting @${user.login} failed (HTTP ${res.status})`);
}

const requester =
  (token: string): GitHubRequest =>
  async (method, path, body) => {
    const res = await fetch(`https://api.github.com${path}`, {
      method,
      headers: { Accept: 'application/vnd.github+json', Authorization: `Bearer ${token}`, 'X-GitHub-Api-Version': '2022-11-28', ...(body ? { 'Content-Type': 'application/json' } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });
    if (!res.ok && res.status !== 404) throw new Error(`GitHub: ${method} ${path} failed (HTTP ${res.status}): ${await res.text()}`);
    return { status: res.status };
  };

if (import.meta.url === `file://${process.argv[1]}`) {
  const env = process.env;
  const [command] = process.argv.slice(2);
  const issueToken = env.COLLABORATOR_TOKEN || env.GITHUB_TOKEN;
  if (command !== 'request' || !env.GITHUB_REPOSITORY || !env.ISSUE_NUMBER || !env.ISSUE_USER_ID || !env.ISSUE_USER_LOGIN || !issueToken) {
    console.error('usage: node scripts/collaborators.ts request (with GITHUB_REPOSITORY, ISSUE_NUMBER, ISSUE_USER_ID, ISSUE_USER_LOGIN and a token in the environment)');
    process.exit(2);
  }
  const org = env.INSTRUCTOR_ORG;
  await handleAccessRequest({
    repo: env.GITHUB_REPOSITORY,
    issue: Number(env.ISSUE_NUMBER),
    user: { id: env.ISSUE_USER_ID, login: env.ISSUE_USER_LOGIN },
    instructorIds: readInstructors().map((i) => String(i.githubId)),
    orgIds: org ? () => orgMemberIds(org, env.ORG_TOKEN || env.GITHUB_TOKEN) : undefined,
    admin: env.COLLABORATOR_TOKEN ? requester(env.COLLABORATOR_TOKEN) : undefined,
    issues: requester(issueToken),
  });
}
