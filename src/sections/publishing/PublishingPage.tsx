import { BookOpen, Database, ExternalLink, GitMerge, GitPullRequest, GitPullRequestClosed, Layers, Link2, ListChecks, SquareTerminal } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { RequireInstructor } from '../../app/RequireInstructor';
import { usePageTitle } from '../../app/usePageTitle';
import { repoUrl, REPO } from '../../publish/config';
import { githubProblem } from '../../publish/editorParts';
import type { PullRequest } from '../../publish/github';
import { usePublisher } from '../../publish/session';
import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { FormError } from '../../ui/Field';
import { Skeleton } from '../../ui/Skeleton';
import styles from './Publishing.module.css';

export function PublishingPage() {
  const { t } = useTranslation();
  usePageTitle(t('nav.publishing'));
  return (
    <RequireInstructor>
      <h1>{t('nav.publishing')}</h1>
      <p className="lead">{t('publishing.lead')}</p>
      <div className={styles.grid}>
        <Card as="section" aria-labelledby="publish-create">
          <h2 id="publish-create">{t('publishing.create')}</h2>
          <ul className={styles.links}>
            <li>
              <Link to="/quizzes/repo/new">
                <ListChecks size={18} aria-hidden="true" /> {t('quiz.newLibraryQuiz')}
              </Link>
            </li>
            <li>
              <Link to="/flashcards/repo/new">
                <Layers size={18} aria-hidden="true" /> {t('cardEditor.newTitle')}
              </Link>
            </li>
            <li>
              <Link to="/warmups/repo/new">
                <SquareTerminal size={18} aria-hidden="true" /> {t('warmupEditor.newTitle')}
              </Link>
            </li>
            <li>
              <Link to="/warmups/datasets/new">
                <Database size={18} aria-hidden="true" /> {t('datasets.newTitle')}
              </Link>
            </li>
            <li>
              <Link to="/material/repo/new">
                <BookOpen size={18} aria-hidden="true" /> {t('materialEditor.newTitle')}
              </Link>
            </li>
          </ul>
          <p className={styles.muted}>
            {t('publishing.offline')}{' '}
            <a href={repoUrl(`/blob/${REPO.base}/content/README.md`)} target="_blank" rel="noopener noreferrer">
              content/README.md <ExternalLink size={12} aria-hidden="true" />
            </a>
          </p>
        </Card>
        <MyPullRequests />
      </div>
    </RequireInstructor>
  );
}

function MyPullRequests() {
  const { t, i18n } = useTranslation();
  const publisher = usePublisher();
  const github = publisher.github;
  const login = publisher.session?.login;
  const [pulls, setPulls] = useState<PullRequest[] | { error: unknown }>();
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!github || !login) return;
    let cancelled = false;
    github.myPulls(login).then(
      (p) => !cancelled && setPulls(p),
      (error: unknown) => !cancelled && setPulls({ error }),
    );
    return () => {
      cancelled = true;
    };
  }, [github, login, attempt]);

  return (
    <Card as="section" aria-labelledby="publish-prs">
      <h2 id="publish-prs">{t('publishing.myPulls')}</h2>
      {!github ? (
        <>
          <p>{t('publish.connectIntro')}</p>
          {publisher.problem === 'noAccess' && <FormError>{t('publish.noAccess', { login })}</FormError>}
          <Button icon={<Link2 size={16} />} disabled={publisher.connecting} onClick={() => void publisher.connect()}>
            {t('publish.connect')}
          </Button>
        </>
      ) : (
        <>
          <p className={styles.muted}>
            {t('publish.as', { login })} ·{' '}
            <a href={repoUrl('/pulls')} target="_blank" rel="noopener noreferrer">
              {t('publishing.allPulls')}
            </a>
          </p>
          {pulls === undefined && <Skeleton lines={3} />}
          {pulls && 'error' in pulls && (
            <>
              <FormError>{githubProblem(pulls.error, t, i18n.language)}</FormError>
              <div>
                <Button
                  size="s"
                  onClick={() => {
                    setPulls(undefined);
                    setAttempt((n) => n + 1);
                  }}
                >
                  {t('catalog.retry')}
                </Button>
              </div>
            </>
          )}
          {Array.isArray(pulls) && pulls.length === 0 && <p>{t('publishing.noPulls')}</p>}
          {Array.isArray(pulls) && pulls.length > 0 && (
            <ul className={styles.pulls}>
              {pulls.map((p) => {
                const state = p.merged_at ? 'merged' : p.state === 'closed' ? 'closed' : 'open';
                const Icon = state === 'merged' ? GitMerge : state === 'closed' ? GitPullRequestClosed : GitPullRequest;
                return (
                  <li key={p.number} data-state={state}>
                    <Icon size={18} aria-hidden="true" />
                    <a href={p.html_url} target="_blank" rel="noopener noreferrer">
                      {p.title}
                    </a>
                    <span className={styles.muted}>
                      #{p.number} · {t(`publishing.state.${state}`)} · {new Date(p.created_at).toLocaleDateString(i18n.language)}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </>
      )}
    </Card>
  );
}
