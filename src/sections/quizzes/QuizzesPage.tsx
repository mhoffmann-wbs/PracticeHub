import { Download, FileUp, GitPullRequest, Pencil, Play, Plus, Share2, Trash2 } from 'lucide-react';
import { InstructorOnly } from '../../app/RequireInstructor';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { usePageTitle } from '../../app/usePageTitle';
import { AssignedStrip } from '../../catalog/AssignedStrip';
import { CatalogBrowser } from '../../catalog/CatalogBrowser';
import { compareEntries } from '../../catalog/search';
import { useContentAccess, visibleEntries } from '../../catalog/access';
import { WithCatalog } from '../../catalog/WithCatalog';
import { parseQuiz } from '../../content/quiz/parse';
import { useMyAttempts } from '../../data/attempts';
import { useSession } from '../../data/session';
import { Button, IconButton } from '../../ui/Button';
import { useConfirm } from '../../ui/Confirm';
import { EmptyState } from '../../ui/EmptyState';
import { AttemptList } from './AttemptList';
import { CalibrationCard } from './Calibration';
import { deleteMyQuiz, loadMyQuizzes, loadMyResults, type MyQuiz } from './local';
import { ShareDialog } from './ShareDialog';
import { downloadQuiz } from './sources';
import styles from './Quizzes.module.css';

const TABS = ['library', 'mine', 'history'] as const;
const QUIZ_TYPES = ['quiz'];
type Tab = (typeof TABS)[number];

export function QuizzesPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  usePageTitle(t('nav.quizzes'));
  const [params, setParams] = useSearchParams();
  const access = useContentAccess();
  const tab: Tab = (TABS as readonly string[]).includes(params.get('tab') ?? '') ? (params.get('tab') as Tab) : 'library';

  return (
    <>
      <h1>{t('nav.quizzes')}</h1>
      <div role="tablist" aria-label={t('nav.quizzes')} className="tabs">
        {TABS.map((id) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            onClick={() => setParams(id === 'library' ? {} : { tab: id }, { replace: true })}
          >
            {t(`quiz.tab.${id}`)}
          </button>
        ))}
      </div>
      <div role="tabpanel" className="tabPanel">
        {tab === 'library' && (
          <InstructorOnly>
            <div className={styles.toolbar}>
              <Button icon={<GitPullRequest size={18} />} onClick={() => navigate('/quizzes/repo/new')}>
                {t('quiz.newLibraryQuiz')}
              </Button>
            </div>
          </InstructorOnly>
        )}
        {tab === 'library' && <AssignedStrip types={QUIZ_TYPES} />}
        {tab === 'library' && (
          <WithCatalog>
            {(catalog) => <CatalogBrowser catalog={catalog} entries={visibleEntries(catalog, access).filter((e) => e.type === 'quiz')} sort={compareEntries} />}
          </WithCatalog>
        )}
        {tab === 'mine' && <MyQuizzes />}
        {tab === 'history' && <History />}
      </div>
    </>
  );
}

function MyQuizzes() {
  const { t } = useTranslation();
  const confirm = useConfirm();
  const navigate = useNavigate();
  const [quizzes, setQuizzes] = useState(loadMyQuizzes);
  const [sharing, setSharing] = useState<MyQuiz>();
  const parsed = useMemo(() => new Map(quizzes.map((q) => [q.id, parseQuiz(q.source, 'quiz.md').quiz])), [quizzes]);
  const sharingQuiz = sharing && parsed.get(sharing.id);

  return (
    <>
      <p className={styles.muted}>{t('quiz.mineIntro')}</p>
      <div className={styles.toolbar}>
        <Button variant="primary" icon={<Plus size={18} />} onClick={() => navigate('/quizzes/mine/new')}>
          {t('quiz.new')}
        </Button>
        <Button icon={<FileUp size={18} />} onClick={() => navigate('/quizzes/mine/import')}>
          {t('quiz.import')}
        </Button>
      </div>
      {quizzes.length === 0 ? (
        <EmptyState title={t('quiz.mineEmpty')}>
          <p>{t('quiz.mineEmptyHint')}</p>
        </EmptyState>
      ) : (
        <ul className={styles.list}>
          {quizzes.map((q) => {
            const quiz = parsed.get(q.id);
            return (
              <li key={q.id}>
                <span className={styles.grow}>
                  <Link to={`/quizzes/mine/${q.id}`}>{quiz?.meta.title ?? t('quiz.broken')}</Link>
                  <span className={styles.muted}> · {quiz ? t('quiz.questionCount', { count: quiz.questions.length }) : t('quiz.needsFixing')}</span>
                </span>
                <span className={styles.rowActions}>
                  <IconButton label={t('quiz.play')} icon={<Play size={18} />} onClick={() => navigate(`/quizzes/mine/${q.id}`)} />
                  <IconButton label={t('quiz.edit')} icon={<Pencil size={18} />} onClick={() => navigate(`/quizzes/mine/${q.id}/edit`)} />
                  {quiz && <IconButton label={t('quiz.share')} icon={<Share2 size={18} />} onClick={() => setSharing(q)} />}
                  {quiz && <IconButton label={t('quiz.download')} icon={<Download size={18} />} onClick={() => downloadQuiz(quiz)} />}
                  <IconButton
                    label={t('quiz.delete')}
                    icon={<Trash2 size={18} />}
                    onClick={async () => {
                      if (!(await confirm(t('quiz.confirmDelete', { title: quiz?.meta.title ?? '' }), { confirmLabel: t('ui.delete'), danger: true }))) return;
                      deleteMyQuiz(q.id);
                      setQuizzes(loadMyQuizzes());
                    }}
                  />
                </span>
              </li>
            );
          })}
        </ul>
      )}
      {sharing && sharingQuiz && <ShareDialog quiz={sharingQuiz} source={sharing.source} onClose={() => setSharing(undefined)} />}
    </>
  );
}

function History() {
  const { t } = useTranslation();
  const session = useSession();
  const { attempts } = useMyAttempts();
  const [results] = useState(loadMyResults);
  if (!attempts.length && !results.length) {
    return (
      <EmptyState title={t('quiz.historyEmpty')}>
        <p>{session.status === 'disabled' ? t('quiz.historyNoAccount') : t('quiz.historyEmptyHint')}</p>
      </EmptyState>
    );
  }
  return (
    <>
      <CalibrationCard attempts={attempts} />
      <AttemptList attempts={attempts} title={t('quiz.historyLibrary')} showQuiz />
      <AttemptList results={results} title={t('quiz.historyOwn')} showQuiz />
    </>
  );
}
