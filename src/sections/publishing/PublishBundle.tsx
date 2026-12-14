import { ExternalLink, GitPullRequest } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { BundleError, readBundle } from '../../publish/bundle';
import { githubProblem } from '../../publish/editorParts';
import type { PublishRequest, PullRequest } from '../../publish/github';
import { usePublisher } from '../../publish/session';
import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { Field, FormError } from '../../ui/Field';
import styles from './Publishing.module.css';

// The repository's owner (or anyone with write access) opens the pull request a colleague without
// access prepared as a zip in the publish dialog. CI checks the content as for any pull request.

type Loaded = { request: PublishRequest; author: string };

export function PublishBundle() {
  const { t, i18n } = useTranslation();
  const publisher = usePublisher();
  const [loaded, setLoaded] = useState<Loaded>();
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [pr, setPr] = useState<PullRequest>();
  const [inputKey, setInputKey] = useState(0);

  if (!publisher.github || !publisher.canWrite) return null;
  const github = publisher.github;
  const login = publisher.session?.login ?? '';

  const load = async (file: File) => {
    setError(undefined);
    setLoaded(undefined);
    setPr(undefined);
    try {
      setLoaded(readBundle(new Uint8Array(await file.arrayBuffer())));
    } catch (err) {
      setError(t('publishing.bundleInvalid', { reason: err instanceof BundleError ? err.message : String(err) }));
    }
  };

  const open = async ({ request, author }: Loaded) => {
    setBusy(true);
    setError(undefined);
    try {
      const body = `${request.body}\n\nPrepared by @${author} in PracticeHub and opened from their zip by @${login}.`;
      setPr(await github.publish({ ...request, body, commitMessage: request.title }));
      setLoaded(undefined);
      setInputKey((k) => k + 1);
    } catch (err) {
      setError(githubProblem(err, t, i18n.language));
    } finally {
      setBusy(false);
    }
  };

  const deleted = loaded?.request.files.filter((f) => f.content === null && !f.bytes) ?? [];
  const changed = loaded?.request.files.filter((f) => f.content !== null || f.bytes) ?? [];

  return (
    <Card as="section" aria-labelledby="publish-bundle">
      <h2 id="publish-bundle">{t('publishing.bundleTitle')}</h2>
      <p className={styles.muted}>{t('publishing.bundleLead')}</p>
      <Field label={t('publishing.bundleFile')}>
        {(p) => <input {...p} key={inputKey} type="file" accept=".zip,application/zip" disabled={busy} onChange={(e) => e.target.files?.[0] && void load(e.target.files[0])} />}
      </Field>
      {loaded && (
        <div className={styles.bundle}>
          <p>
            <strong>{loaded.request.title}</strong>
            <br />
            <span className={styles.muted}>{t('publishing.bundleBy', { author: `@${loaded.author}` })}</span>
          </p>
          <ul className={styles.bundleFiles}>
            {changed.map((f) => (
              <li key={f.path}>
                <code>{f.path}</code> <span className={styles.muted}>{t('publishing.bundleAdded')}</span>
              </li>
            ))}
            {deleted.map((f) => (
              <li key={f.path}>
                <code>{f.path}</code> <span className={styles.muted}>{t('publishing.bundleDeleted')}</span>
              </li>
            ))}
          </ul>
          <div>
            <Button variant="primary" icon={<GitPullRequest size={16} />} disabled={busy} onClick={() => void open(loaded)}>
              {busy ? t('publish.publishing') : t('publishing.bundleSubmit')}
            </Button>
          </div>
        </div>
      )}
      {pr && (
        <p role="status">
          {t('publishing.bundleDone', { number: pr.number })}{' '}
          <a href={pr.html_url} target="_blank" rel="noopener noreferrer">
            {pr.title} <ExternalLink size={12} aria-hidden="true" />
          </a>
        </p>
      )}
      <FormError>{error}</FormError>
    </Card>
  );
}
