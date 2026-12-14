import { describe, expect, it } from 'vitest';
import { handleAccessRequest, type GitHubRequest } from './collaborators.ts';

function fake(status = 201) {
  const calls: { method: string; path: string; body?: unknown }[] = [];
  const request: GitHubRequest = async (method, path, body) => {
    calls.push({ method, path, body });
    return { status: method === 'PUT' ? status : 201 };
  };
  return { calls, request };
}

const base = { repo: 'acme/hub', issue: 5, user: { id: '42', login: 'ann' }, instructorIds: ['42'], log: () => undefined };

describe('access requests', () => {
  it('invites someone on the instructor list, comments and closes the issue', async () => {
    const admin = fake(201);
    const issues = fake();
    await expect(handleAccessRequest({ ...base, admin: admin.request, issues: issues.request })).resolves.toBe('invited');
    expect(admin.calls).toEqual([{ method: 'PUT', path: '/repos/acme/hub/collaborators/ann', body: { permission: 'push' } }]);
    expect(issues.calls.map((c) => `${c.method} ${c.path}`)).toEqual(['POST /repos/acme/hub/issues/5/comments', 'PATCH /repos/acme/hub/issues/5']);
    expect(JSON.stringify(issues.calls[0]!.body)).toContain('https://github.com/acme/hub/invitations');
  });

  it('accepts members of the instructor organisation', async () => {
    const admin = fake(201);
    const outcome = await handleAccessRequest({ ...base, instructorIds: [], orgIds: async () => ['7', '42'], admin: admin.request, issues: fake().request });
    expect(outcome).toBe('invited');
  });

  it('closes the request of someone who already has access or a pending invitation', async () => {
    const issues = fake();
    await expect(handleAccessRequest({ ...base, admin: fake(204).request, issues: issues.request })).resolves.toBe('already');
    expect(issues.calls.at(-1)).toMatchObject({ method: 'PATCH' });
  });

  it('leaves the request open for the owner when the author isn’t listed or the organisation can’t be read', async () => {
    const admin = fake();
    const issues = fake();
    const outcome = await handleAccessRequest({
      ...base,
      instructorIds: ['1'],
      orgIds: async () => {
        throw new Error('HTTP 403');
      },
      admin: admin.request,
      issues: issues.request,
    });
    expect(outcome).toBe('notListed');
    expect(admin.calls).toEqual([]);
    expect(issues.calls.map((c) => c.method)).toEqual(['POST']);
  });

  it('only comments when no token may add collaborators', async () => {
    const issues = fake();
    await expect(handleAccessRequest({ ...base, issues: issues.request })).resolves.toBe('notConfigured');
    expect(issues.calls.map((c) => c.method)).toEqual(['POST']);
  });

  it('fails loudly when GitHub refuses the invitation', async () => {
    await expect(handleAccessRequest({ ...base, admin: fake(403).request, issues: fake().request })).rejects.toThrow('HTTP 403');
  });
});
