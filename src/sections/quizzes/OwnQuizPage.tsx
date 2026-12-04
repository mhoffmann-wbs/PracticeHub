import { Copy, Download, GitPullRequest, Pencil, Share2 } from 'lucide-react';
import { InstructorOnly } from '../../app/RequireInstructor';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useParams } from 'react-router';
import { NotFound } from '../../app/NotFound';
import { usePageTitle } from '../../app/usePageTitle';
import { Button } from '../../ui/Button';
import { AttemptList } from './AttemptList';
import { copySource } from './editor/drafts';
import { getMyQuiz, loadMyResults, saveMyResult } from './local';
import { QuizRunner } from './player/QuizRunner';
import { QuizHeader } from './QuizHeader';
import { ShareDialog } from './ShareDialog';
import { downloadQuiz, loadFromSource } from './sources';
import styles from './Quizzes.module.css';

/** A quiz the student made or imported; it lives in this browser. */
export function OwnQuizPage() {
  const { t } = useTranslation();
  const { quizId = '' } = useParams();
  const navigate = useNavigate();
  const stored = useMemo(() => getMyQuiz(quizId), [quizId]);
  const loaded = useMemo(() => (stored ? loadFromSource(stored.source, `own:${quizId}`, 'own') : undefined), [stored, quizId]);
  const [sharing, setSharing] = useState(false);
  const [results, setResults] = useState(() => loadMyResults().filter((r) => r.quizId === quizId));
  usePageTitle(loaded?.parsed?.meta.title ?? t('quiz.myQuizzes'));

  if (!stored) return <NotFound />;
  if (!loaded?.quiz || !loaded.parsed) {
    return (
      <>
        <QuizHeader title={t('quiz.broken')} />
        <p className={styles.warning}>{t('quiz.brokenHint')}</p>
        <Link to={`/quizzes/mine/${quizId}/edit`}>{t('quiz.edit')}</Link>
      </>
    );
  }
  const { quiz, parsed } = loaded;
  const copyOwn = () => navigate('/quizzes/mine/new', { state: { source: copySource(stored.source, (title) => t('editor.copyOf', { title })) } });

  const header = (
    <>
      <QuizHeader
        title={parsed.meta.title}
        description={parsed.meta.description}
        actions={
          <>
            <Button size="s" icon={<Pencil size={16} />} onClick={() => navigate(`/quizzes/mine/${quizId}/edit`)}>
              {t('quiz.edit')}
            </Button>
            <Button size="s" icon={<Copy size={16} />} onClick={copyOwn}>
              {t('quiz.copy')}
            </Button>
            <Button size="s" icon={<Share2 size={16} />} onClick={() => setSharing(true)}>
              {t('quiz.share')}
            </Button>
            <Button size="s" icon={<Download size={16} />} onClick={() => downloadQuiz(parsed)}>
              {t('quiz.download')}
            </Button>
            <InstructorOnly>
              <Button size="s" icon={<GitPullRequest size={16} />} onClick={() => navigate('/quizzes/repo/new', { state: { source: stored.source } })}>
                {t('quiz.publishToLibrary')}
              </Button>
            </InstructorOnly>
          </>
        }
      />
      <p className={styles.muted}>{t('quiz.ownHint')}</p>
    </>
  );

  return (
    <>
      <QuizRunner
        quiz={quiz}
        header={header}
        history={<AttemptList results={results} title={t('quiz.yourAttempts')} />}
        onSubmit={({ result }) => {
          saveMyResult({ quizId, title: parsed.meta.title, points: result.points, maxPoints: result.maxPoints, percent: result.percent });
          setResults(loadMyResults().filter((r) => r.quizId === quizId));
        }}
      />
      {sharing && <ShareDialog quiz={parsed} source={stored.source} onClose={() => setSharing(false)} />}
    </>
  );
}
