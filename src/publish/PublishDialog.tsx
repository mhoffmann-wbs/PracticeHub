import { Download, ExternalLink, GitFork, GitPullRequest, KeyRound, Link2 } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '../ui/Button';
import { Dialog } from '../ui/Dialog';
import { githubProblem, useReportLink } from './editorParts';
import { Field, FormError, FormStack, Input } from '../ui/Field';
import { bundleChanges, bundleFileName, downloadBundle } from './bundle';
import { repoUrl } from './config';
import { GitHubError, type FileChange, type GitHub, type PullRequest } from './github';
import styles from './Publish.module.css';
import { usePublisher } from './session';
import { pullRequestBody } from './summary';

export interface PublishDialogProps {
  /** Suggested pull request title. */
  title: string;
  branchHint: string;
  /** Builds the file changes and the summary once GitHub is connected. */
  prepare: (github: GitHub, login: string) => Promise<{ files: FileChange[]; changes: string[] }>;
  /** The file being edited and the version it was loaded at: publishing checks nobody changed it meanwhile. */
  conflict?: { path: string; sha: string; mine: string };
  /** Where the content will be in the app after merging. */
  link?: string;
  /** Replace the editor content with the version on main (after a conflict). */
  onUseMain?: (text: string, sha: string) => void;
  onPublished?: (pr: PullRequest) => void;
  onClose: () => void;
  /** The dialog's heading instead of "Publish as pull request". */
  heading?: string;
  /** Shown above the form (e.g. what a deletion removes). */
  intro?: ReactNode;
  /** The submit button deletes something. */
  danger?: boolean;
  /** A message for errors `prepare` throws on purpose; undefined for the usual ones. */
  describeError?: (error: unknown) => string | undefined;
}

/** How changes leave the app: straight to the repository, from the user's fork, or as a zip for its owner. */
type Route = 'direct' | 'fork' | 'zip';

type Step =
  | { name: 'form' }
  | { name: 'conflict'; theirs: string; sha: string; route: Route }
  | { name: 'done'; pr: PullRequest; fork: boolean }
  | { name: 'zipped'; fileName: string }
  | { name: 'access'; issue: string };

/** How long the dialog keeps checking whether an access request was granted. */
const ACCESS_POLL_MS = 15_000;
const ACCESS_POLL_TIMES = 40;

/** Connect GitHub if needed, then publish the changes as a pull request. */
export function PublishDialog({ title, branchHint, prepare, conflict, link, onUseMain, onPublished, onClose, heading, intro, danger = false, describeError }: PublishDialogProps) {
  const { t, i18n } = useTranslation();
  const publisher = usePublisher();
  // Opened from a problem report: the pull request names the reports it answers.
  const { reports } = useReportLink();
  const [prTitle, setPrTitle] = useState(title);
  const [note, setNote] = useState('');
  const [step, setStep] = useState<Step>({ name: 'form' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const [status, setStatus] = useState<string>();

  // After an access request: check now and then whether the invitation was accepted.
  const waitingForAccess = step.name === 'access';
  const { canWrite, recheck } = publisher;
  useEffect(() => {
    if (!waitingForAccess || canWrite) return;
    let times = 0;
    const timer = setInterval(() => {
      if (++times > ACCESS_POLL_TIMES) clearInterval(timer);
      else void recheck().catch(() => undefined);
    }, ACCESS_POLL_MS);
    return () => {
      clearInterval(timer);
    };
  }, [waitingForAccess, canWrite, recheck]);

  const requestAccess = async (github: GitHub) => {
    setBusy(true);
    setError(undefined);
    try {
      const login = publisher.session?.login ?? '';
      const issue = await github.createIssue(`Access request: @${login}`, accessRequestBody(login));
      setStep({ name: 'access', issue: issue.html_url });
    } catch (err) {
      if (!(err instanceof GitHubError && err.status === 401)) setError(githubProblem(err, t, i18n.language));
    } finally {
      setBusy(false);
    }
  };

  const publish = async (github: GitHub, route: Route, ignoreConflict = false) => {
    setBusy(true);
    setError(undefined);
    try {
      if (conflict && !ignoreConflict) {
        const current = await github.getFile(conflict.path);
        if (current && current.sha !== conflict.sha && current.text !== conflict.mine) {
          setStep({ name: 'conflict', theirs: current.text, sha: current.sha, route });
          return;
        }
      }
      const login = publisher.session?.login ?? '';
      const { files, changes } = await prepare(github, login);
      const request = {
        files,
        title: prTitle.trim() || title,
        body: pullRequestBody({ changes, note, author: login, link, files: files.map((f) => f.path), reports }),
        branchHint,
      };
      if (route === 'zip') {
        const fileName = bundleFileName(branchHint);
        downloadBundle(bundleChanges(request, login), fileName);
        setStep({ name: 'zipped', fileName });
        return;
      }
      let fork;
      if (route === 'fork') {
        setStatus(t('publish.forking'));
        fork = await github.ensureFork();
        setStatus(undefined);
      }
      const pr = await github.publish(request, { fork });
      setStep({ name: 'done', pr, fork: !!fork });
      // The reports it answers are closed once it is merged (checked in the inbox).
      if (reports.length) void import('../data/reports').then(({ linkReportsToPull }) => linkReportsToPull(reports, pr.number)).catch(() => undefined);
      onPublished?.(pr);
    } catch (err) {
      // A token GitHub no longer accepts is forgotten by the client, and the dialog asks to connect again.
      if (!(err instanceof GitHubError && err.status === 401)) setError(describeError?.(err) ?? githubProblem(err, t, i18n.language));
    } finally {
      setBusy(false);
      setStatus(undefined);
    }
  };

  const route: Route = publisher.canWrite ? 'direct' : 'fork';

  return (
    <Dialog open onClose={onClose} title={step.name === 'done' ? t('publish.doneTitle') : (heading ?? t('publish.title'))}>
      {step.name === 'done' ? (
        <div className={styles.stack}>
          <p>{t('publish.done', { number: step.pr.number })}</p>
          <a className={styles.prLink} href={step.pr.html_url} target="_blank" rel="noopener noreferrer">
            <GitPullRequest size={18} aria-hidden="true" /> {step.pr.title} <ExternalLink size={14} aria-hidden="true" />
          </a>
          {step.fork && <p className={styles.muted}>{t('publish.doneFork')}</p>}
          <p className={styles.muted}>{t('publish.doneHint')}</p>
        </div>
      ) : step.name === 'zipped' ? (
        <div className={styles.stack}>
          <p>{t('publish.zipped', { file: step.fileName })}</p>
          <p className={styles.muted}>{t('publish.zippedHint')}</p>
        </div>
      ) : step.name === 'access' ? (
        <div className={styles.stack}>
          {publisher.canWrite ? (
            <>
              <p role="status">{t('publish.accessGranted')}</p>
              <div>
                <Button variant="primary" onClick={() => setStep({ name: 'form' })}>
                  {t('publish.continue')}
                </Button>
              </div>
            </>
          ) : (
            <>
              <p>{t('publish.accessRequested')}</p>
              <div className={styles.actions}>
                <a className={styles.prLink} href={repoUrl('/invitations')} target="_blank" rel="noopener noreferrer">
                  {t('publish.invitations')} <ExternalLink size={14} aria-hidden="true" />
                </a>
                <a href={step.issue} target="_blank" rel="noopener noreferrer">
                  {t('publish.accessIssue')} <ExternalLink size={14} aria-hidden="true" />
                </a>
              </div>
              <p className={styles.muted} role="status">
                {t('publish.accessWaiting')}
              </p>
              <div className={styles.actions}>
                <Button onClick={() => void recheck().catch(() => undefined)}>{t('publish.accessCheck')}</Button>
                <Button variant="ghost" onClick={() => setStep({ name: 'form' })}>
                  {t('publish.back')}
                </Button>
              </div>
            </>
          )}
        </div>
      ) : !publisher.github ? (
        <div className={styles.stack}>
          <p>{t('publish.connectIntro')}</p>
          {publisher.problem === 'expired' && <FormError>{t('publish.expired')}</FormError>}
          {publisher.problem === 'failed' && <FormError>{t('publish.connectFailed')}</FormError>}
          <div>
            <Button variant="primary" icon={<Link2 size={16} />} disabled={publisher.connecting} onClick={() => void publisher.connect()}>
              {t('publish.connect')}
            </Button>
          </div>
          <p className={styles.muted}>{t('publish.scopeNote')}</p>
        </div>
      ) : step.name === 'conflict' ? (
        <div className={styles.stack}>
          <FormError>{t('publish.conflict')}</FormError>
          <div className={styles.compare}>
            <Field label={t('publish.theirs')}>{(p) => <textarea {...p} readOnly className={styles.code} value={step.theirs} />}</Field>
            <Field label={t('publish.mine')}>{(p) => <textarea {...p} readOnly className={styles.code} value={conflict?.mine ?? ''} />}</Field>
          </div>
          <div className={styles.actions}>
            {onUseMain && (
              <Button
                onClick={() => {
                  onUseMain(step.theirs, step.sha);
                  onClose();
                }}
              >
                {t('publish.useMain')}
              </Button>
            )}
            <Button variant="danger" disabled={busy} onClick={() => publisher.github && void publish(publisher.github, step.route, true)}>
              {t('publish.publishMine')}
            </Button>
          </div>
          <FormError>{error}</FormError>
        </div>
      ) : (
        <FormStack
          onSubmit={(e) => {
            e.preventDefault();
            if (publisher.github) void publish(publisher.github, route);
          }}
        >
          {intro}
          <p className={styles.muted}>{t('publish.as', { login: publisher.session?.login })}</p>
          {!publisher.canWrite && <p>{t('publish.noAccess', { login: publisher.session?.login })}</p>}
          <Field label={t('publish.prTitle')}>{(p) => <Input {...p} value={prTitle} onChange={(e) => setPrTitle(e.target.value)} />}</Field>
          <Field label={t('publish.note')} hint={t('publish.noteHint')}>
            {(p) => <textarea {...p} className={styles.code} rows={3} value={note} onChange={(e) => setNote(e.target.value)} />}
          </Field>
          <FormError>{error}</FormError>
          {status && <p role="status">{status}</p>}
          {publisher.canWrite ? (
            <div>
              <Button type="submit" variant={danger ? 'danger' : 'primary'} icon={<GitPullRequest size={16} />} disabled={busy}>
                {busy ? t('publish.publishing') : t('publish.submit')}
              </Button>
            </div>
          ) : (
            <div className={styles.choices}>
              <div>
                <Button type="submit" variant={danger ? 'danger' : 'primary'} icon={<GitFork size={16} />} disabled={busy}>
                  {busy ? t('publish.publishing') : t('publish.viaFork')}
                </Button>
                <p className={styles.muted}>{t('publish.viaForkHint')}</p>
              </div>
              <div>
                <Button icon={<KeyRound size={16} />} disabled={busy} onClick={() => publisher.github && void requestAccess(publisher.github)}>
                  {t('publish.getAccess')}
                </Button>
                <p className={styles.muted}>{t('publish.getAccessHint')}</p>
              </div>
              <div>
                <Button icon={<Download size={16} />} disabled={busy} onClick={() => publisher.github && void publish(publisher.github, 'zip')}>
                  {t('publish.asZip')}
                </Button>
                <p className={styles.muted}>{t('publish.asZipHint')}</p>
              </div>
            </div>
          )}
        </FormStack>
      )}
    </Dialog>
  );
}

/** The access request issue: the workflow reads who opened it, not this text. */
const accessRequestBody = (login: string) =>
  [
    `@${login} would like to publish content from PracticeHub directly.`,
    '',
    'If this account is on the instructor list (content/instructors.yml or the INSTRUCTOR_ORG organisation), the access-request workflow invites it as a collaborator and closes this issue. Otherwise the repository owner decides.',
  ].join('\n');
