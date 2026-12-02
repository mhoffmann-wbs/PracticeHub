import { GitPullRequest, Save } from 'lucide-react';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useParams } from 'react-router';
import { InstructorOnly } from '../../app/RequireInstructor';
import { usePageTitle } from '../../app/usePageTitle';
import { Button } from '../../ui/Button';
import { EmptyState } from '../../ui/EmptyState';
import { useToast } from '../../ui/Toast';
import { saveMyQuiz } from './local';
import { QuizRunner } from './player/QuizRunner';
import { QuizHeader } from './QuizHeader';
import { loadFromSource, shareId, sourceFromShare } from './sources';
import styles from './Quizzes.module.css';

/** A quiz someone shared as a link: play it, or save it to my quizzes. */
export function SharedQuizPage() {
  const { t } = useTranslation();
  const toast = useToast();
  const navigate = useNavigate();
  const { data = '' } = useParams();
  const source = useMemo(() => sourceFromShare(data), [data]);
  const loaded = useMemo(() => (source ? loadFromSource(source, `shared:${shareId(data)}`, 'shared') : undefined), [source, data]);
  usePageTitle(loaded?.parsed?.meta.title ?? t('quiz.sharedQuiz'));

  if (!source || !loaded?.quiz || !loaded.parsed) {
    return (
      <EmptyState title={t('quiz.sharedBroken')} headingLevel={1}>
        <p>{t('quiz.sharedBrokenHint')}</p>
      </EmptyState>
    );
  }
  const { quiz, parsed } = loaded;
  const header = (
    <>
      <QuizHeader
        title={parsed.meta.title}
        description={parsed.meta.description}
        actions={
          <>
            <Button
              size="s"
              icon={<Save size={16} />}
              onClick={() => {
                const id = saveMyQuiz(source);
                toast(t('quiz.saved'), 'success');
                navigate(`/quizzes/mine/${id}`);
              }}
            >
              {t('quiz.saveToMine')}
            </Button>
            <InstructorOnly>
              <Button size="s" icon={<GitPullRequest size={16} />} onClick={() => navigate('/quizzes/repo/new', { state: { source, promoted: true } })}>
                {t('quiz.addToLibrary')}
              </Button>
            </InstructorOnly>
          </>
        }
      />
      <p className={styles.muted}>{t('quiz.sharedHint')}</p>
    </>
  );
  return <QuizRunner quiz={quiz} header={header} onSubmit={() => undefined} />;
}
