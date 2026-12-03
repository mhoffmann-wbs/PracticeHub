import { useSyncExternalStore } from 'react';
import { z } from 'zod';
import { readSession, writeSession } from '../lib/storage';
import { GITHUB_API, REPO } from './config';
import { createGitHub, GitHubError, type GitHub } from './github';

// The instructor's GitHub token for publishing: asked for once per browser tab (popup), kept in
// memory and sessionStorage only (ph.github), never in Firestore. One connection per tab, shared
// by every component: a token GitHub no longer accepts (401) is forgotten everywhere at once, so
// each place that needs GitHub offers to connect again.

const stateSchema = z.object({ token: z.string(), login: z.string(), canWrite: z.boolean() });
type GitHubSession = z.infer<typeof stateSchema>;

const KEY = 'github';

export type PublishProblem = 'notConnected' | 'noAccess' | 'expired' | 'failed';

export interface Publisher {
  session?: GitHubSession;
  github?: GitHub;
  connecting: boolean;
  problem?: PublishProblem;
  /** Opens GitHub's popup and checks write access to the repository. */
  connect: () => Promise<GitHub | undefined>;
  /** Clears an expired or revoked token (e.g. after a 401). */
  forget: () => void;
}

interface State {
  session?: GitHubSession;
  github?: GitHub;
  connecting: boolean;
  problem?: PublishProblem;
}

let state: State | undefined;
const listeners = new Set<() => void>();

const current = (): State => (state ??= withClient({ session: readSession(KEY, stateSchema), connecting: false }));

function update(patch: Partial<State>) {
  state = withClient({ ...current(), ...patch });
  for (const listener of listeners) listener();
}

// The client is made once per token, so effects that depend on it don't run again on every render.
function withClient(next: State): State {
  const token = next.session?.canWrite ? next.session.token : undefined;
  const github = token ? (state?.github && state.session?.token === token ? state.github : clientFor(token)) : undefined;
  return { ...next, github };
}

const clientFor = (token: string) => createGitHub({ token, repo: REPO, api: GITHUB_API, onUnauthorized: forget });

function forget() {
  writeSession(KEY, undefined);
  update({ session: undefined, problem: 'expired' });
}

async function connect(): Promise<GitHub | undefined> {
  update({ connecting: true, problem: undefined });
  try {
    const { requestGitHubToken } = await import('../data/auth');
    const token = await requestGitHubToken();
    const github = createGitHub({ token, repo: REPO, api: GITHUB_API });
    const { login } = await github.user();
    const next = { token, login, canWrite: await github.canWrite(login) };
    writeSession(KEY, next);
    update({ session: next, connecting: false, problem: next.canWrite ? undefined : 'noAccess' });
    return current().github;
  } catch (err) {
    update({ connecting: false, problem: err instanceof GitHubError && err.status === 401 ? 'expired' : 'failed' });
    return undefined;
  }
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

/** Connection to GitHub for publishing; components get a client once connected with write access. */
export function usePublisher(): Publisher {
  const { session, github, connecting, problem } = useSyncExternalStore(subscribe, current);
  return {
    session,
    github,
    connecting,
    problem: problem ?? (session && !session.canWrite ? 'noAccess' : undefined),
    connect,
    forget,
  };
}
