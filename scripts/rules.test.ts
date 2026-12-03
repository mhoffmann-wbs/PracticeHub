import { describe, expect, it } from 'vitest';
import { orgMemberIds, renderRules } from './rules.ts';

describe('instructor rules', () => {
  it('lists each GitHub id once, sorted', () => {
    expect(renderRules('ids: __INSTRUCTOR_GITHUB_IDS__', ['20', '3', '20'])).toBe("ids: ['20','3']");
  });

  it('reads every page of an organisation’s or a team’s members', async () => {
    const urls: string[] = [];
    const fetchFake = (async (url: string | URL | Request) => {
      urls.push(String(url));
      const page = Number(new URL(String(url)).searchParams.get('page'));
      const members = page === 1 ? Array.from({ length: 100 }, (_, i) => ({ id: i + 1, login: `m${i}` })) : [{ id: 500, login: 'last' }];
      return new Response(JSON.stringify(members), { status: 200 });
    }) as typeof fetch;
    const ids = await orgMemberIds('acme/teachers', 'token', fetchFake);
    expect(ids).toHaveLength(101);
    expect(ids.at(-1)).toBe('500');
    expect(urls).toEqual(['https://api.github.com/orgs/acme/teams/teachers/members?per_page=100&page=1', 'https://api.github.com/orgs/acme/teams/teachers/members?per_page=100&page=2']);
  });

  it('fails rather than deploying rules without the organisation’s members', async () => {
    const empty = (async () => new Response('[]', { status: 200 })) as typeof fetch;
    await expect(orgMemberIds('acme', undefined, empty)).rejects.toThrow(/no members of acme/);
    const denied = (async () => new Response('{}', { status: 404 })) as typeof fetch;
    await expect(orgMemberIds('acme', undefined, denied)).rejects.toThrow(/HTTP 404/);
  });
});
