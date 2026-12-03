import { FileUp } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { usePageTitle } from '../../app/usePageTitle';
import { Card } from '../../ui/Card';
import { FormError } from '../../ui/Field';
import { quizFromFile } from './importFile';
import { QuizHeader } from './QuizHeader';
import styles from './Quizzes.module.css';

/** Import a Mentimeter results export (.xlsx) or a quiz file (.md); the result opens in the editor. */
export function ImportPage() {
  const { t } = useTranslation();
  usePageTitle(t('quiz.import'));
  const navigate = useNavigate();

  return (
    <>
      <QuizHeader title={t('quiz.import')} backTo="/quizzes?tab=mine" />
      <QuizFileImport onImport={(state) => navigate('/quizzes/mine/new', { state })} />
    </>
  );
}

/** The file picker for a quiz import, also the editor's Import tab. */
export function QuizFileImport({ onImport }: { onImport: (result: { source: string; warnings: string[] }) => void }) {
  const { t } = useTranslation();
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);

  const onFile = async (file: File) => {
    setError(undefined);
    setBusy(true);
    try {
      onImport(await quizFromFile(file));
    } catch {
      setError(t('quiz.importFailed'));
    }
    setBusy(false);
  };

  return (
    <Card as="section" className={styles.history}>
      <p>{t('quiz.importIntro')}</p>
      <ul>
        <li>{t('quiz.importMentimeter')}</li>
        <li>{t('quiz.importMarkdown')}</li>
      </ul>
      <label className={styles.fileButton}>
        <FileUp size={18} aria-hidden="true" />
        {busy ? t('quiz.importing') : t('quiz.chooseFile')}
        <input
          type="file"
          accept=".xlsx,.md"
          disabled={busy}
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = '';
            if (file) void onFile(file);
          }}
        />
      </label>
      <FormError>{error}</FormError>
    </Card>
  );
}
