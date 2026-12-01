import { FileUp } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { usePageTitle } from '../../app/usePageTitle';
import { Card } from '../../ui/Card';
import { FormError } from '../../ui/Field';
import { QuizHeader } from './QuizHeader';
import styles from './Quizzes.module.css';

/** Import a Mentimeter results export (.xlsx) or a quiz file (.md); the result opens in the editor. */
export function ImportPage() {
  const { t } = useTranslation();
  usePageTitle(t('quiz.import'));
  const navigate = useNavigate();
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);

  const onFile = async (file: File) => {
    setError(undefined);
    setBusy(true);
    try {
      if (file.name.toLowerCase().endsWith('.md')) {
        navigate('/quizzes/mine/new', { state: { source: await file.text() } });
      } else {
        // Loaded only here: SheetJS is large.
        const [{ readWorkbook }, { importMentimeter }, { serializeQuiz }] = await Promise.all([
          import('../../content/importers/xlsx'),
          import('../../content/importers/mentimeter'),
          import('../../content/quiz/serialize'),
        ]);
        const title = file.name.replace(/\.xlsx$/i, '').replace(/[_-]+/g, ' ').trim();
        const { quiz, warnings } = importMentimeter(await readWorkbook(await file.arrayBuffer()), { title, stripHints: true });
        if (!quiz.questions.length) throw new Error(warnings[0] ?? 'empty');
        navigate('/quizzes/mine/new', { state: { source: serializeQuiz(quiz), warnings } });
      }
    } catch {
      setError(t('quiz.importFailed'));
      setBusy(false);
    }
  };

  return (
    <>
      <QuizHeader title={t('quiz.import')} backTo="/quizzes?tab=mine" />
      <Card as="section" className={styles.history}>
        <p>{t('quiz.importIntro')}</p>
        <ul>
          <li>{t('quiz.importMentimeter')}</li>
          <li>{t('quiz.importMarkdown')}</li>
        </ul>
        <label className={styles.fileButton}>
          <FileUp size={18} aria-hidden="true" />
          {busy ? t('quiz.importing') : t('quiz.chooseFile')}
          <input type="file" accept=".xlsx,.md" disabled={busy} onChange={(e) => e.target.files?.[0] && void onFile(e.target.files[0])} />
        </label>
        <FormError>{error}</FormError>
      </Card>
    </>
  );
}
