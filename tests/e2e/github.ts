import type { Page, Route } from '@playwright/test';
import { SEED } from '../../scripts/emulatorSeed';

/**
 * A fake GitHub for publishing tests: answers the REST calls the app makes, serves `files`
 * from "main", and records what would be committed. Also pretends the instructor already
 * connected GitHub in this tab (the token the popup would give).
 */
export async function fakeGitHub(page: Page, files: Record<string, string>, { firstPull = 42 } = {}) {
  const shas: Record<string, string> = Object.fromEntries(Object.keys(files).map((p) => [p, 'sha-1']));
  const merged = new Set<number>();
  const recorded = { blobs: [] as string[], encodings: [] as string[], trees: [] as { path: string; sha: string | null }[][], pulls: [] as { title: string; body: string; head: string }[] };

  await page.addInitScript((login) => {
    sessionStorage.setItem('ph.github', JSON.stringify({ token: 'test-token', login, canWrite: true }));
  }, SEED.instructor.githubName);

  await page.route('https://api.github.com/**', async (route: Route) => {
    const url = new URL(route.request().url());
    const method = route.request().method();
    const path = url.pathname.replace(/^\/repos\/[^/]+\/[^/]+/, '');
    const json = (status: number, body: unknown) => route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) });
    const body = route.request().postDataJSON() as Record<string, unknown> | null;

    if (url.pathname === '/user') return json(200, { login: SEED.instructor.githubName, id: 1001 });
    if (path.startsWith('/collaborators/')) return json(200, { permission: 'write' });
    if (method === 'GET' && path.startsWith('/contents/')) {
      const file = decodeURIComponent(path.slice('/contents/'.length));
      const below = Object.keys(files).filter((f) => f.startsWith(`${file}/`));
      const inFolder = below.filter((f) => !f.slice(file.length + 1).includes('/'));
      const folders = [...new Set(below.filter((f) => !inFolder.includes(f)).map((f) => f.slice(file.length + 1).split('/')[0]!))];
      if (!(file in files) && below.length) {
        return json(200, [...inFolder.map((f) => ({ name: f.slice(file.length + 1), path: f, type: 'file', sha: shas[f] })), ...folders.map((name) => ({ name, path: `${file}/${name}`, type: 'dir' }))]);
      }
      if (!(file in files)) return json(404, { message: 'Not Found' });
      return json(200, { sha: shas[file], encoding: 'base64', content: Buffer.from(files[file]!).toString('base64') });
    }
    if (path === '/git/ref/heads/main') return json(200, { object: { sha: 'head-1' } });
    if (path === '/git/commits/head-1') return json(200, { sha: 'head-1', tree: { sha: 'tree-1' } });
    if (method === 'POST' && path === '/git/blobs') {
      recorded.blobs.push(String(body?.content));
      recorded.encodings.push(String(body?.encoding));
      return json(201, { sha: `blob-${recorded.blobs.length}` });
    }
    if (method === 'POST' && path === '/git/trees') {
      recorded.trees.push((body?.tree as { path: string; sha: string | null }[]).map(({ path: p, sha }) => ({ path: p, sha })));
      return json(201, { sha: 'tree-2' });
    }
    if (method === 'POST' && path === '/git/commits') return json(201, { sha: 'commit-2' });
    if (method === 'POST' && path === '/git/refs') return json(201, { object: { sha: 'commit-2' } });
    const pullMatch = /^\/pulls\/(\d+)$/.exec(path);
    if (method === 'GET' && pullMatch) {
      const number = Number(pullMatch[1]);
      const index = number - firstPull;
      const pull = recorded.pulls[index];
      if (!pull) return json(404, { message: 'Not Found' });
      return json(200, {
        number,
        html_url: `https://github.com/mhoffmann-wbs/PracticeHub/pull/${number}`,
        title: pull.title,
        state: merged.has(number) ? 'closed' : 'open',
        merged_at: merged.has(number) ? new Date().toISOString() : null,
        created_at: new Date().toISOString(),
        user: { login: SEED.instructor.githubName },
        head: { ref: pull.head },
      });
    }
    if (method === 'POST' && path === '/pulls') {
      recorded.pulls.push({ title: String(body?.title), body: String(body?.body), head: String(body?.head) });
      return json(201, {
        number: firstPull - 1 + recorded.pulls.length,
        html_url: `https://github.com/mhoffmann-wbs/PracticeHub/pull/${firstPull - 1 + recorded.pulls.length}`,
        title: body?.title,
        state: 'open',
        created_at: new Date().toISOString(),
        user: { login: SEED.instructor.githubName },
        head: { ref: body?.head },
      });
    }
    if (method === 'GET' && path === '/pulls') return json(200, []);
    return json(404, { message: `fake GitHub: no route for ${method} ${url.pathname}` });
  });

  return {
    recorded,
    /** Merges a pull request the app opened. */
    merge(number: number) {
      merged.add(number);
    },
    /** Simulates someone else changing a file on main after it was loaded. */
    changeOnMain(file: string, text: string) {
      files[file] = text;
      shas[file] = `sha-${Number(shas[file]?.slice(4) ?? 1) + 1}`;
    },
  };
}
