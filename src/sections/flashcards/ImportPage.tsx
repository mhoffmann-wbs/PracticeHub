import { Download, FileUp, GitPullRequest, Save } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { InstructorOnly } from '../../app/RequireInstructor';
import { usePageTitle } from '../../app/usePageTitle';
import { cardCount } from '../../content/cards/model';
import { serializePack } from '../../content/cards/serialize';
import type { ImportResult } from '../../content/importers/cards';
import { formatIssue } from '../../content/issues';
import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { Field, FormError, Input } from '../../ui/Field';
import { QuizHeader } from '../quizzes/QuizHeader';
import { handOverImport } from './EditorPages';
import { importFiles, rawUrl, titleFromName, type InputFile } from './importFiles';
import { saveMyPack } from './local';
import styles from './Flashcards.module.css';

/** Import flashcards from a file or URL: prep-app JSON, single-page HTML apps, CSV/TSV, pack zips. */
export function ImportPage() {
  const { t } = useTranslation();
  usePageTitle(t('cards.importTitle'));
  const navigate = useNavigate();
  const [title, setTitle] = useState('');
  const [url, setUrl] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const [result, setResult] = useState<ImportResult>();

  const run = (files: InputFile[]) => {
    const name = title.trim() || titleFromName(files[0]?.name ?? '') || t('nav.flashcards');
    setResult(importFiles(files, name));
  };

  const fromFiles = async (list: FileList) => {
    setError(undefined);
    setBusy(true);
    try {
      run(await Promise.all([...list].map(async (f) => ({ name: f.name, bytes: new Uint8Array(await f.arrayBuffer()) }))));
    } catch {
      setError(t('cards.importFailed'));
    } finally {
      setBusy(false);
    }
  };

  const fromUrl = async () => {
    setError(undefined);
    setBusy(true);
    try {
      const target = rawUrl(url);
      const response = await fetch(target);
      if (!response.ok) throw new Error(String(response.status));
      run([{ name: target, bytes: new Uint8Array(await response.arrayBuffer()) }]);
    } catch {
      // Most often the server doesn't allow reading from other sites (CORS).
      setError(t('cards.urlFailed'));
    } finally {
      setBusy(false);
    }
  };

  const pack = result?.pack;
  return (
    <>
      <QuizHeader title={t('cards.importTitle')} backTo="/flashcards" backLabel={t('cards.backToPacks')} />
      <Card as="section" className={styles.importCard}>
        <p>{t('cards.importIntro')}</p>
        <ul>
          <li>{t('cards.formats.json')}</li>
          <li>{t('cards.formats.html')}</li>
          <li>{t('cards.formats.csv')}</li>
          <li>{t('cards.formats.zip')}</li>
        </ul>
        <Field label={t('cards.packTitle')} hint={t('cards.packTitleHint')}>
          {(p) => <Input {...p} value={title} onChange={(e) => setTitle(e.target.value)} />}
        </Field>
        <label className={styles.fileButton}>
          <FileUp size={18} aria-hidden="true" />
          {busy ? t('quiz.importing') : t('cards.chooseFiles')}
          <input type="file" multiple accept=".json,.html,.htm,.csv,.tsv,.txt,.zip" disabled={busy} onChange={(e) => e.target.files?.length && void fromFiles(e.target.files)} />
        </label>
        <form
          className={styles.urlRow}
          onSubmit={(e) => {
            e.preventDefault();
            if (url.trim()) void fromUrl();
          }}
        >
          <Field label={t('cards.fromUrl')} hint={t('cards.fromUrlHint')}>
            {(p) => <Input {...p} type="url" placeholder="https://" value={url} onChange={(e) => setUrl(e.target.value)} />}
          </Field>
          <Button type="submit" icon={<Download size={18} />} disabled={busy || !url.trim()}>
            {t('cards.load')}
          </Button>
        </form>
        <FormError>{error}</FormError>
      </Card>

      {result && (
        <Card as="section" aria-labelledby="import-result" className={styles.importCard}>
          <h2 id="import-result">{pack ? pack.meta.title : t('cards.importFailed')}</h2>
          {pack && (
            <p role="status">
              {t('cards.imported', { cards: cardCount(pack), subtopics: pack.subtopics.length })}
            </p>
          )}
          {result.issues.length > 0 && (
            <ul className={pack ? styles.warnings : styles.errors}>
              {result.issues.slice(0, 20).map((i, n) => (
                <li key={n}>{formatIssue(i)}</li>
              ))}
            </ul>
          )}
          {pack && (
            <div className={styles.actions}>
              <Button variant="primary" icon={<Save size={18} />} onClick={() => navigate(`/flashcards/mine/${saveMyPack(pack)}`)}>
                {t('cards.saveToMine')}
              </Button>
              <InstructorOnly>
                <Button
                  icon={<GitPullRequest size={18} />}
                  onClick={() => {
                    handOverImport(serializePack(pack));
                    navigate('/flashcards/repo/new');
                  }}
                >
                  {t('cards.toLibraryEditor')}
                </Button>
              </InstructorOnly>
            </div>
          )}
        </Card>
      )}
    </>
  );
}
