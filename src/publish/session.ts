import { useCallback, useState } from 'react';
import { z } from 'zod';
import { readSession, writeSession } from '../lib/storage';
import { GITHUB_API, REPO } from './config';
import { createGitHub, GitHubError, type GitHub } from './github';

// The instructor's GitHub token for publishing: asked for once per browser tab (popup), kept in
// memory and sessionStorage only (ph.github), never in Firestore.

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

const clientFor = (token: string) => createGitHub({ token, repo: REPO, api: GITHUB_API });

/** Connection to GitHub for publishing; components get a client once connected with write access. */
export function usePublisher(): Publisher {
  const [session, setSession] = useState<GitHubSession | undefined>(() => readSession(KEY, stateSchema));
  const [connecting, setConnecting] = useState(false);
  const [problem, setProblem] = useState<PublishProblem>();

  const forget = useCallback(() => {
    writeSession(KEY, undefined);
    setSession(undefined);
    setProblem('expired');
  }, []);

  const connect = useCallback(async () => {
    setConnecting(true);
    setProblem(undefined);
    try {
      const { requestGitHubToken } = await import('../data/auth');
      const token = await requestGitHubToken();
      const github = clientFor(token);
      const { login } = await github.user();
      const next = { token, login, canWrite: await github.canWrite(login) };
      writeSession(KEY, next);
      setSession(next);
      if (!next.canWrite) setProblem('noAccess');
      return next.canWrite ? github : undefined;
    } catch (err) {
      setProblem(err instanceof GitHubError && err.status === 401 ? 'expired' : 'failed');
      return undefined;
    } finally {
      setConnecting(false);
    }
  }, []);

  const github = session?.canWrite ? clientFor(session.token) : undefined;
  return { session, github, connecting, problem: problem ?? (session && !session.canWrite ? 'noAccess' : undefined), connect, forget };
}
