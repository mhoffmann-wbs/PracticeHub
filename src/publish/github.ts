import { z } from 'zod';
import { slugify } from '../content/markdown';

// A small GitHub REST client for publishing content as pull requests. `fetch` is injected, so the
// tests run against a fake GitHub. Only src/publish/ talks to GitHub.

export class GitHubError extends Error {
  readonly status: number;
  /** Set when GitHub refused because the hourly request limit is used up: when it resets. */
  readonly rateLimitReset?: Date;
  constructor(status: number, message: string, rateLimitReset?: Date) {
    super(message);
    this.status = status;
    this.rateLimitReset = rateLimitReset;
  }
}

export interface Repo {
  owner: string;
  name: string;
  base: string;
}

export interface FileChange {
  /** Path in the repository, e.g. "content/quizzes/x.md". */
  path: string;
  /** New text content; null deletes the file. */
  content: string | null;
  /** Binary content (an image) instead of text. */
  bytes?: Uint8Array;
}

export interface PublishRequest {
  files: FileChange[];
  title: string;
  body: string;
  /** Becomes part of the branch name, e.g. "quiz-uml-clustering". */
  branchHint: string;
  commitMessage?: string;
}

const userSchema = z.object({ login: z.string(), id: z.number() });
const refSchema = z.object({ object: z.object({ sha: z.string() }) });
const commitSchema = z.object({ sha: z.string(), tree: z.object({ sha: z.string() }) });
const shaSchema = z.object({ sha: z.string() });
const contentSchema = z.object({ sha: z.string(), content: z.string(), encoding: z.literal('base64') });
const pullSchema = z.object({
  number: z.number(),
  html_url: z.string(),
  title: z.string(),
  state: z.string(),
  merged_at: z.string().nullable().optional(),
  created_at: z.string(),
  user: z.object({ login: z.string() }).nullable(),
  head: z.object({ ref: z.string() }),
});
export type PullRequest = z.infer<typeof pullSchema>;

/** A repository by owner and name (e.g. the user's fork). */
export interface RepoName {
  owner: string;
  name: string;
}

const forkSchema = z.object({ name: z.string(), owner: z.object({ login: z.string() }) });
const issueSchema = z.object({ number: z.number(), html_url: z.string() });

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** Text ↔ base64 for the contents API, UTF-8 safe. */
export const encodeBase64 = (text: string) => btoa(String.fromCharCode(...new TextEncoder().encode(text)));
export const bytesToBase64 = (bytes: Uint8Array) => {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(binary);
};
export const decodeBase64 = (b64: string) => new TextDecoder().decode(Uint8Array.from(atob(b64.replace(/\s/g, '')), (c) => c.charCodeAt(0)));

/** The random suffix keeps a retry (or a colleague publishing the same item) in the same minute from clashing. */
export function branchName(hint: string, now = new Date(), random = Math.random): string {
  const stamp = now.toISOString().slice(0, 16).replace(/[-:T]/g, '').replace(/^(\d{8})/, '$1-');
  const suffix = Math.floor(random() * 36 ** 4).toString(36).padStart(4, '0');
  return `content/${slugify(hint).slice(0, 60)}-${stamp}-${suffix}`;
}

/** `onUnauthorized` is called when GitHub no longer accepts the token (revoked or replaced). */
export function createGitHub({
  token,
  repo,
  api,
  fetch: fetchImpl = fetch,
  onUnauthorized,
  sleep = wait,
}: {
  token: string;
  repo: Repo;
  api: string;
  fetch?: typeof fetch;
  onUnauthorized?: () => void;
  /** Waits between checks whether a new fork is ready (tests pass a no-op). */
  sleep?: (ms: number) => Promise<void>;
}) {
  const repoBase = (r: RepoName) => `${api}/repos/${r.owner}/${r.name}`;
  const base = repoBase(repo);

  async function call<T>(url: string, schema: z.ZodType<T>, init?: { method?: string; body?: unknown }): Promise<T> {
    const res = await fetchImpl(url.startsWith('http') ? url : `${base}${url}`, {
      method: init?.method ?? 'GET',
      headers: {
        Accept: 'application/vnd.github+json',
        Authorization: `Bearer ${token}`,
        'X-GitHub-Api-Version': '2022-11-28',
        ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
      },
      body: init?.body ? JSON.stringify(init.body) : undefined,
    });
    if (!res.ok) {
      const message = await res.json().then((j: { message?: string }) => j.message ?? '', () => '');
      if (res.status === 401) onUnauthorized?.();
      const reset = Number(res.headers.get('x-ratelimit-reset'));
      const limited = (res.status === 403 || res.status === 429) && res.headers.get('x-ratelimit-remaining') === '0' && reset > 0;
      throw new GitHubError(res.status, message || res.statusText, limited ? new Date(reset * 1000) : undefined);
    }
    return schema.parse(await res.json());
  }

  async function listFilesDeep(path: string): Promise<string[]> {
    let entries: { path: string; type: string }[];
    try {
      entries = await call(`/contents/${path.split('/').map(encodeURIComponent).join('/')}?ref=${repo.base}`, z.array(z.object({ path: z.string(), type: z.string() })));
    } catch (err) {
      if (err instanceof GitHubError && err.status === 404) return [];
      throw err;
    }
    const nested = await Promise.all(entries.filter((e) => e.type === 'dir').map((e) => listFilesDeep(e.path)));
    return [...entries.filter((e) => e.type === 'file').map((e) => e.path), ...nested.flat()].sort();
  }

  return {
    /** The signed-in GitHub user. */
    user: () => call(`${api}/user`, userSchema),

    /** Whether the user may push to the repository (write, maintain or admin). */
    async canWrite(login: string): Promise<boolean> {
      try {
        const { permission } = await call(`/collaborators/${encodeURIComponent(login)}/permission`, z.object({ permission: z.string() }));
        return ['admin', 'maintain', 'write'].includes(permission);
      } catch (err) {
        if (err instanceof GitHubError && (err.status === 403 || err.status === 404)) return false;
        throw err;
      }
    },

    /** A file on the base branch with its blob sha (to detect later changes), or undefined. */
    async getFile(path: string): Promise<{ text: string; sha: string } | undefined> {
      try {
        const file = await call(`/contents/${path.split('/').map(encodeURIComponent).join('/')}?ref=${repo.base}`, contentSchema);
        return { text: decodeBase64(file.content), sha: file.sha };
      } catch (err) {
        if (err instanceof GitHubError && err.status === 404) return undefined;
        throw err;
      }
    },

    /** The names of the files in a folder on the base branch (none when it doesn't exist). */
    async listFiles(path: string): Promise<string[]> {
      try {
        const entries = await call(`/contents/${path.split('/').map(encodeURIComponent).join('/')}?ref=${repo.base}`, z.array(z.object({ name: z.string(), type: z.string() })));
        return entries.filter((e) => e.type === 'file').map((e) => e.name);
      } catch (err) {
        if (err instanceof GitHubError && err.status === 404) return [];
        throw err;
      }
    },

    /** Every file in a folder and its subfolders on the base branch, as repository paths (none when it doesn't exist). */
    listFilesDeep,

    /**
     * The user's fork of the repository, created when missing (GitHub returns an existing fork
     * instead of making a second one), once its branch can be written to, and brought up to date
     * with the base branch where that works (the commit is built on the base branch's head anyway).
     */
    async ensureFork(): Promise<RepoName> {
      const created = await call('/forks', forkSchema, { method: 'POST', body: { default_branch_only: true } });
      const fork = { owner: created.owner.login, name: created.name };
      for (let attempt = 0; ; attempt++) {
        try {
          await call(`${repoBase(fork)}/git/ref/heads/${repo.base}`, refSchema);
          break;
        } catch (err) {
          // A new fork takes a few seconds before its branches exist.
          if (!(err instanceof GitHubError && (err.status === 404 || err.status === 409)) || attempt >= 15) throw err;
          await sleep(2000);
        }
      }
      await call(`${repoBase(fork)}/merge-upstream`, z.unknown(), { method: 'POST', body: { branch: repo.base } }).catch((err: unknown) => {
        if (!(err instanceof GitHubError && (err.status === 409 || err.status === 422))) throw err;
      });
      return fork;
    },

    /** Opens an issue on the repository. */
    createIssue: (title: string, body: string) => call('/issues', issueSchema, { method: 'POST', body: { title, body } }),

    /**
     * One commit with all changes on a new branch, and a pull request into the base branch. With
     * `fork`, the branch goes to the user's fork and the pull request comes from there.
     */
    async publish(request: PublishRequest, { fork }: { fork?: RepoName } = {}): Promise<PullRequest> {
      const target = fork ? repoBase(fork) : base;
      const head = await call(`/git/ref/heads/${repo.base}`, refSchema);
      const parent = await call(`/git/commits/${head.object.sha}`, commitSchema);
      const tree = await Promise.all(
        request.files.map(async (f) => {
          if (f.bytes) {
            const blob = await call(`${target}/git/blobs`, shaSchema, { method: 'POST', body: { content: bytesToBase64(f.bytes), encoding: 'base64' } });
            return { path: f.path, mode: '100644', type: 'blob', sha: blob.sha };
          }
          if (f.content === null) return { path: f.path, mode: '100644', type: 'blob', sha: null };
          const blob = await call(`${target}/git/blobs`, shaSchema, { method: 'POST', body: { content: f.content, encoding: 'utf-8' } });
          return { path: f.path, mode: '100644', type: 'blob', sha: blob.sha };
        }),
      );
      const newTree = await call(`${target}/git/trees`, shaSchema, { method: 'POST', body: { base_tree: parent.tree.sha, tree } });
      const commit = await call(`${target}/git/commits`, shaSchema, {
        method: 'POST',
        body: { message: request.commitMessage ?? request.title, tree: newTree.sha, parents: [parent.sha] },
      });
      const branch = branchName(request.branchHint);
      await call(`${target}/git/refs`, shaSchema.or(z.object({ object: z.object({ sha: z.string() }) })), { method: 'POST', body: { ref: `refs/heads/${branch}`, sha: commit.sha } });
      return call('/pulls', pullSchema, {
        method: 'POST',
        body: { title: request.title, head: fork ? `${fork.owner}:${branch}` : branch, base: repo.base, body: request.body, ...(fork ? { maintainer_can_modify: true } : {}) },
      });
    },

    /** Whether a pull request is still open, merged or closed without merging. */
    async pullState(number: number): Promise<'open' | 'merged' | 'closed'> {
      const pull = await call(`/pulls/${number}`, pullSchema);
      return pull.merged_at ? 'merged' : pull.state === 'closed' ? 'closed' : 'open';
    },

    /** Recent content pull requests by this user (branches the app created). */
    async myPulls(login: string): Promise<PullRequest[]> {
      const pulls = await call(`/pulls?state=all&per_page=50&sort=created&direction=desc`, z.array(pullSchema));
      return pulls.filter((p) => p.user?.login === login && p.head.ref.startsWith('content/'));
    },
  };
}

export type GitHub = ReturnType<typeof createGitHub>;
