import { describe, expect, it } from 'vitest';
import { branchName, createGitHub, decodeBase64, encodeBase64, GitHubError } from './github';

const repo = { owner: 'acme', name: 'hub', base: 'main' };
const api = 'https://api.test';

/** A fake GitHub answering by method and path; records every request. */
function fakeGitHub(routes: Record<string, (body: unknown) => [number, unknown]>) {
  const calls: { method: string; path: string; body: unknown }[] = [];
  const fetchFake = (async (input: string | URL | Request, init?: RequestInit) => {
    const url = new URL(String(input));
    const method = init?.method ?? 'GET';
    const body = init?.body ? JSON.parse(String(init.body)) : undefined;
    calls.push({ method, path: url.pathname + url.search, body });
    const route = routes[`${method} ${url.pathname}`];
    const [status, json] = route ? route(body) : [404, { message: 'Not Found' }];
    return new Response(JSON.stringify(json), { status, headers: { 'Content-Type': 'application/json' } });
  }) as typeof fetch;
  return { calls, github: createGitHub({ token: 't0k', repo, api, fetch: fetchFake, sleep: async () => undefined }) };
}

describe('GitHub client', () => {
  it('publishes all changes as one commit on a new branch and opens a pull request', async () => {
    let blob = 0;
    const { calls, github } = fakeGitHub({
      'GET /repos/acme/hub/git/ref/heads/main': () => [200, { object: { sha: 'head1' } }],
      'GET /repos/acme/hub/git/commits/head1': () => [200, { sha: 'head1', tree: { sha: 'tree1' } }],
      'POST /repos/acme/hub/git/blobs': () => [201, { sha: `blob${++blob}` }],
      'POST /repos/acme/hub/git/trees': () => [201, { sha: 'tree2' }],
      'POST /repos/acme/hub/git/commits': () => [201, { sha: 'commit2' }],
      'POST /repos/acme/hub/git/refs': () => [201, { object: { sha: 'commit2' } }],
      'POST /repos/acme/hub/pulls': () => [201, { number: 7, html_url: 'https://github.com/acme/hub/pull/7', title: 'T', state: 'open', created_at: 'now', user: { login: 'me' }, head: { ref: 'content/x' } }],
    });
    const pr = await github.publish({
      title: 'Update quiz',
      body: 'Body',
      branchHint: 'Quiz uml-clustering',
      files: [
        { path: 'content/quizzes/a.md', content: 'Größe ✓' },
        { path: 'content/topics.yml', content: 'topics' },
        { path: 'content/old.md', content: null },
        { path: 'content/flashcards/p/images/a.png', content: null, bytes: new Uint8Array([137, 80, 78, 71]) },
      ],
    });
    expect(pr.number).toBe(7);
    const tree = calls.find((c) => c.path.endsWith('/git/trees'))!.body as { base_tree: string; tree: unknown[] };
    expect(tree.base_tree).toBe('tree1');
    expect(tree.tree).toEqual([
      { path: 'content/quizzes/a.md', mode: '100644', type: 'blob', sha: 'blob1' },
      { path: 'content/topics.yml', mode: '100644', type: 'blob', sha: 'blob2' },
      { path: 'content/old.md', mode: '100644', type: 'blob', sha: null },
      { path: 'content/flashcards/p/images/a.png', mode: '100644', type: 'blob', sha: 'blob3' },
    ]);
    const blobs = calls.filter((c) => c.path.endsWith('/git/blobs')).map((c) => c.body);
    expect(blobs[2]).toEqual({ content: 'iVBORw==', encoding: 'base64' });
    expect(calls.find((c) => c.path.endsWith('/git/commits') && c.method === 'POST')!.body).toMatchObject({ parents: ['head1'], tree: 'tree2' });
    const ref = calls.find((c) => c.path.endsWith('/git/refs'))!.body as { ref: string };
    expect(ref.ref).toMatch(/^refs\/heads\/content\/quiz-uml-clustering-\d{8}-\d{4}-[0-9a-z]{4}$/);
    expect(calls.find((c) => c.path.endsWith('/pulls'))!.body).toMatchObject({ title: 'Update quiz', base: 'main', head: ref.ref.replace('refs/heads/', '') });
  });

  it('publishes from the user’s fork: forks once ready, syncs it, writes there and opens the pull request from it', async () => {
    let refChecks = 0;
    const pull = { number: 8, html_url: 'u', title: 'T', state: 'open', created_at: 'now', user: { login: 'ann' }, head: { ref: 'content/x' } };
    const { calls, github } = fakeGitHub({
      'POST /repos/acme/hub/forks': () => [202, { name: 'hub-1', owner: { login: 'ann' } }],
      'GET /repos/ann/hub-1/git/ref/heads/main': () => (++refChecks < 3 ? [404, { message: 'Not Found' }] : [200, { object: { sha: 'old' } }]),
      'POST /repos/ann/hub-1/merge-upstream': () => [409, { message: 'conflict' }],
      'GET /repos/acme/hub/git/ref/heads/main': () => [200, { object: { sha: 'head1' } }],
      'GET /repos/acme/hub/git/commits/head1': () => [200, { sha: 'head1', tree: { sha: 'tree1' } }],
      'POST /repos/ann/hub-1/git/blobs': () => [201, { sha: 'blob1' }],
      'POST /repos/ann/hub-1/git/trees': () => [201, { sha: 'tree2' }],
      'POST /repos/ann/hub-1/git/commits': () => [201, { sha: 'commit2' }],
      'POST /repos/ann/hub-1/git/refs': () => [201, { object: { sha: 'commit2' } }],
      'POST /repos/acme/hub/pulls': () => [201, pull],
    });
    const fork = await github.ensureFork();
    expect(fork).toEqual({ owner: 'ann', name: 'hub-1' });
    expect(refChecks).toBe(3);
    expect(calls.find((c) => c.path.endsWith('/forks'))!.body).toEqual({ default_branch_only: true });
    await github.publish({ title: 'T', body: 'B', branchHint: 'quiz x', files: [{ path: 'content/quizzes/a.md', content: 'a' }] }, { fork });
    expect(calls.find((c) => c.path === '/repos/ann/hub-1/git/commits')!.body).toMatchObject({ parents: ['head1'] });
    const ref = (calls.find((c) => c.path.endsWith('/git/refs'))!.body as { ref: string }).ref.replace('refs/heads/', '');
    expect(calls.find((c) => c.path === '/repos/acme/hub/pulls')!.body).toMatchObject({ head: `ann:${ref}`, base: 'main', maintainer_can_modify: true });
    expect(calls.some((c) => c.method === 'POST' && c.path.startsWith('/repos/acme/hub/git/'))).toBe(false);
  });

  it('gives up on a fork that never gets ready, and opens issues', async () => {
    const { github } = fakeGitHub({
      'POST /repos/acme/hub/forks': () => [202, { name: 'hub', owner: { login: 'ann' } }],
      'POST /repos/acme/hub/issues': () => [201, { number: 3, html_url: 'https://github.com/acme/hub/issues/3' }],
    });
    await expect(github.ensureFork()).rejects.toMatchObject({ status: 404 });
    await expect(github.createIssue('Access request: @ann', 'Please')).resolves.toEqual({ number: 3, html_url: 'https://github.com/acme/hub/issues/3' });
  });

  it('lists the files of a folder, and none for a missing folder', async () => {
    const { github } = fakeGitHub({
      'GET /repos/acme/hub/contents/content/flashcards/p/images': () => [200, [{ name: 'a.png', type: 'file' }, { name: 'sub', type: 'dir' }]],
    });
    expect(await github.listFiles('content/flashcards/p/images')).toEqual(['a.png']);
    expect(await github.listFiles('content/flashcards/q/images')).toEqual([]);
  });

  it('lists a folder with its subfolders', async () => {
    const { github } = fakeGitHub({
      'GET /repos/acme/hub/contents/content/flashcards/p': () => [200, [{ name: 'pack.md', path: 'content/flashcards/p/pack.md', type: 'file' }, { name: 'images', path: 'content/flashcards/p/images', type: 'dir' }]],
      'GET /repos/acme/hub/contents/content/flashcards/p/images': () => [200, [{ name: 'a.png', path: 'content/flashcards/p/images/a.png', type: 'file' }]],
    });
    expect(await github.listFilesDeep('content/flashcards/p')).toEqual(['content/flashcards/p/images/a.png', 'content/flashcards/p/pack.md']);
    expect(await github.listFilesDeep('content/flashcards/q')).toEqual([]);
  });

  it('reads files from the base branch and reports missing ones as undefined', async () => {
    const { github } = fakeGitHub({
      'GET /repos/acme/hub/contents/content/quizzes/a.md': () => [200, { sha: 's1', content: encodeBase64('Hällo\n'), encoding: 'base64' }],
    });
    await expect(github.getFile('content/quizzes/a.md')).resolves.toEqual({ text: 'Hällo\n', sha: 's1' });
    await expect(github.getFile('content/quizzes/missing.md')).resolves.toBeUndefined();
  });

  it('checks write permission and turns API errors into GitHubErrors', async () => {
    const { github } = fakeGitHub({
      'GET /repos/acme/hub/collaborators/me/permission': () => [200, { permission: 'write' }],
      'GET /repos/acme/hub/collaborators/guest/permission': () => [403, { message: 'Must have push access' }],
      'GET /user': () => [401, { message: 'Bad credentials' }],
    });
    await expect(github.canWrite('me')).resolves.toBe(true);
    await expect(github.canWrite('guest')).resolves.toBe(false);
    await expect(github.user()).rejects.toEqual(new GitHubError(401, 'Bad credentials'));
  });

  it('lists only the user’s content pull requests', async () => {
    const pr = (n: number, login: string, ref: string) => ({ number: n, html_url: `u${n}`, title: `t${n}`, state: 'open', created_at: 'now', user: { login }, head: { ref } });
    const { github } = fakeGitHub({ 'GET /repos/acme/hub/pulls': () => [200, [pr(1, 'me', 'content/a'), pr(2, 'me', 'feature/x'), pr(3, 'other', 'content/b')]] });
    expect((await github.myPulls('me')).map((p) => p.number)).toEqual([1]);
  });

  it('reports a token GitHub no longer accepts, and when a used-up rate limit resets', async () => {
    let unauthorized = 0;
    const respond = (status: number, headers: Record<string, string>) =>
      createGitHub({ token: 't', repo, api, onUnauthorized: () => unauthorized++, fetch: (async () => new Response('{"message":"no"}', { status, headers })) as typeof fetch });
    await expect(respond(401, {}).getFile('a.md')).rejects.toMatchObject({ status: 401 });
    expect(unauthorized).toBe(1);
    const limited = await respond(403, { 'x-ratelimit-remaining': '0', 'x-ratelimit-reset': '1800000000' }).getFile('a.md').catch((e: unknown) => e);
    expect(limited).toMatchObject({ status: 403, rateLimitReset: new Date(1_800_000_000_000) });
    const forbidden = await respond(403, { 'x-ratelimit-remaining': '4000' }).getFile('a.md').catch((e: unknown) => e);
    expect((forbidden as GitHubError).rateLimitReset).toBeUndefined();
    expect(unauthorized).toBe(1);
  });
});

describe('helpers', () => {
  it('round-trips UTF-8 through base64 and makes safe branch names', () => {
    expect(decodeBase64(encodeBase64('Übung: ✓ 🚀'))).toBe('Übung: ✓ 🚀');
    expect(branchName('Quiz: Ünsupervised & co', new Date('2026-12-01T19:05:00Z'), () => 0)).toBe('content/quiz-unsupervised-co-20261201-1905-0000');
  });
});
