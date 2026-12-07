import { useCallback, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Copy, ExternalLink, Pencil } from 'lucide-react';
import { useNavigate, useParams } from 'react-router';
import { InstructorOnly } from '../../app/RequireInstructor';
import { repoUrl, REPO } from '../../publish/config';
import { DeleteItemButton } from '../../publish/DeleteItemButton';
import styles from './Quizzes.module.css';
import { usePageTitle } from '../../app/usePageTitle';
import { CatalogItem } from '../../catalog/CatalogItem';
import { TranslationLinks } from '../../catalog/TranslationLinks';
import { useContentItem, useVocabulary } from '../../catalog/useCatalog';
import { quizItemSchema, type QuizItem } from '../../content/quiz/model';
import type { Catalog, CatalogEntry } from '../../content/schema';
import { primaryAssignment, TIMED_GRACE_MS } from '../../data/assignmentModel';
import { saveAttempt, useMyAttempts } from '../../data/attempts';
import { quizPractice } from '../../data/gameModel';
import { useActiveTime, useItemProgress } from '../../data/progress';
import { useSession } from '../../data/session';
import { Button } from '../../ui/Button';
import { MarkdownImages } from '../../ui/Markdown';
import { Skeleton } from '../../ui/Skeleton';
import { Tag } from '../../ui/Tag';
import { AttemptList } from './AttemptList';
import { QuizRunner, type Submission } from './player/QuizRunner';
import type { LoadedQuiz } from './player/session';
import { ItemSharing } from '../batches/ItemSharing';
import { StartLiveButton } from '../live/StartLiveDialog';
import { ReportTarget } from '../reports/ReportButton';
import { ItemReportButton } from '../reports/ReportButton';
import { QuizHeader } from './QuizHeader';
import { QuizOverview } from './QuizOverview';
import { TimedQuiz } from './TimedQuiz';
import { quizImages } from './images';
import { catalogKeyLoader, groupKeyLoader } from './sources';
import { versionsOf } from '../../catalog/translations';

export function CatalogQuizPage() {
  const { id } = useParams();
  return (
    <CatalogItem type="quiz" id={id}>
      {(catalog, entry) => <CatalogQuiz key={entry.key} catalog={catalog} entry={entry} />}
    </CatalogItem>
  );
}

function CatalogQuiz({ catalog, entry }: { catalog: Catalog; entry: CatalogEntry }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  usePageTitle(entry.title);
  const vocab = useVocabulary(catalog);
  const item = useContentItem(catalog, entry, quizItemSchema);
  const loadKey = useMemo(() => catalogKeyLoader(entry.id, catalog.version), [entry.id, catalog.version]);
  const tags = (
    <>
      {entry.courses.map((c) => (
        <Tag key={c} color={`var(--course-${c}, var(--muted))`}>
          {vocab.courseName(c)}
        </Tag>
      ))}
      {entry.topics.map((topic) => (
        <Tag key={topic}>{vocab.topicName(topic)}</Tag>
      ))}
      {entry.set && <Tag color="var(--accent)">{vocab.setName(entry.set)}</Tag>}
      <TranslationLinks catalog={catalog} entry={entry} />
    </>
  );
  const header = (
    <QuizHeader
      title={entry.title}
      description={entry.description}
      tags={tags}
      actions={
        <>
          <InstructorOnly>
            <Button size="s" icon={<Pencil size={16} />} onClick={() => navigate(`/quizzes/${entry.id}/edit`)}>
              {t('quiz.edit')}
            </Button>
            <Button size="s" icon={<Copy size={16} />} onClick={() => navigate(`/quizzes/${entry.id}/copy`)}>
              {t('quiz.copy')}
            </Button>
            {item.status === 'ready' && <StartLiveButton item={item.item} />}
            <DeleteItemButton catalog={catalog} entry={entry} />
            {entry.source && (
              <a className={styles.githubLink} href={repoUrl(`/blob/${REPO.base}/content/${entry.source}`)} target="_blank" rel="noopener noreferrer">
                <ExternalLink size={14} aria-hidden="true" /> {t('publish.onGitHub')}
              </a>
            )}
          </InstructorOnly>
          <ItemReportButton entry={entry} />
        </>
      }
      extra={
        <InstructorOnly>
          <ItemSharing catalog={catalog} entry={entry} />
          {item.status === 'ready' && <QuizOverview item={item.item} loadKey={loadKey} />}
        </InstructorOnly>
      }
    />
  );
  return (
    <>
      {item.status !== 'ready' && header}
      {item.status === 'loading' && <Skeleton lines={6} />}
      {item.status === 'error' && (
        <p role="alert">
          {t('quiz.loadError')} <Button size="s" onClick={item.retry}>{t('catalog.retry')}</Button>
        </p>
      )}
      {item.status === 'ready' && (
        <ReportTarget.Provider value={entry.key}>
          <MarkdownImages.Provider value={quizImages(item.item)}>
            <QuizArea catalog={catalog} entry={entry} item={item.item} header={header} />
          </MarkdownImages.Provider>
        </ReportTarget.Provider>
      )}
    </>
  );
}

type Progress = ReturnType<typeof useItemProgress>;

/**
 * While a timed quiz for the student's batch is upcoming or open (and shortly after, so an attempt
 * left running still gets submitted), it replaces self-paced practice. A timed quiz shared in one
 * language can be taken in any (step 38): it counts for the shared version.
 */
function QuizArea({ catalog, entry, item, header }: { catalog: Catalog; entry: CatalogEntry; item: QuizItem; header: React.ReactNode }) {
  const session = useSession();
  const [now] = useState(() => Date.now());
  const versions = useMemo(() => versionsOf(catalog.entries, entry).map((e) => e.key), [catalog, entry]);
  const assignment = session.status === 'signedIn' ? primaryAssignment(session.assignments ?? [], versions, now) : undefined;
  const timed = assignment?.kind === 'timed' && now < assignment.closesAt + TIMED_GRACE_MS ? assignment : undefined;
  const progress = useItemProgress(timed?.contentKey ?? item.key, 'quiz');
  const { report, flush } = progress;
  useActiveTime((seconds) => report({ addTimeSec: seconds }));
  const loadKey = useMemo(() => groupKeyLoader(catalog, entry), [catalog, entry]);
  if (timed) {
    return (
      <TimedQuiz
        item={item}
        loadKey={loadKey}
        assignment={timed}
        header={header}
        onDone={() => {
          report({ completed: true, percent: 100 });
          flush();
        }}
      />
    );
  }
  return <TrackedQuiz item={item} version={catalog.version} header={header} progress={progress} />;
}

/** A repo quiz: attempts are saved to the account and count as progress. */
function TrackedQuiz({ item, version, header, progress }: { item: QuizItem; version: string; header: React.ReactNode; progress: Progress }) {
  const { t } = useTranslation();
  const session = useSession();
  const signedIn = session.status === 'signedIn';
  const quiz: LoadedQuiz = useMemo(() => ({ contentKey: item.key, kind: 'catalog', item, loadKey: catalogKeyLoader(item.id, version) }), [item, version]);
  const { report, flush, record } = progress;
  const { attempts } = useMyAttempts(item.key);
  const open = !!record && !record.completed && record.percent > 0;

  // Answers given on this page count as practice (not those of an attempt resumed from before).
  const lastAnswered = useRef<number>(undefined);
  const onProgress = useCallback(
    (answered: number, answerable: number) => {
      const practised = lastAnswered.current !== undefined && answered > lastAnswered.current;
      lastAnswered.current = answered;
      // Up to 99 % while answering; 100 % and "done" come with the submission.
      if (answered > 0) report({ percent: Math.min(99, Math.round((answered / Math.max(1, answerable)) * 100)), ...(practised ? { game: { practice: true } } : {}) });
    },
    [report],
  );

  const onSubmit = async ({ state, item: played, result }: Submission) => {
    if (!signedIn) return;
    await saveAttempt({
      contentKey: item.key,
      title: item.title,
      startedAt: new Date(state.startedAt),
      answers: state.answers,
      results: result.results,
      points: result.points,
      maxPoints: result.maxPoints,
      percent: result.percent,
      answered: result.answered,
      answerable: result.answerable,
    });
    // Progress: done, with the score of a full attempt; per question whether it was right (for weak topics).
    const full = played.questions.length === item.questions.length;
    report({
      completed: true,
      percent: 100,
      ...(full ? { score: result.points, maxScore: result.maxPoints } : {}),
      details: Object.fromEntries(Object.entries(result.results).filter(([, r]) => r.scorable).map(([id, r]) => [id, { correct: r.correct ?? false }])),
      game: quizPractice(played.questions, item.topics, result.results),
    });
    flush();
  };

  return (
    <QuizRunner
      quiz={quiz}
      header={header}
      onProgress={onProgress}
      onSubmit={onSubmit}
      history={<AttemptList attempts={attempts} title={t('quiz.yourAttempts')} />}
      started={open}
      onDiscard={() => {
        // Back to 0 %, so the quiz leaves "Continue" (a finished quiz keeps its 100 %).
        if (open) {
          report({ percent: 0 });
          flush();
        }
      }}
    />
  );
}
