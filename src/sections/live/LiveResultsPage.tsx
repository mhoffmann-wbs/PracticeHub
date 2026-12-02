import { ArrowLeft, Download } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router';
import { NotFound } from '../../app/NotFound';
import { RequireInstructor } from '../../app/RequireInstructor';
import { usePageTitle } from '../../app/usePageTitle';
import { formatDateTime } from '../../catalog/assignmentText';
import { useContentItem, useFreshEntry } from '../../catalog/useCatalog';
import { WithCatalog } from '../../catalog/WithCatalog';
import { isAnswerable, quizItemSchema, type QuizItem, type QuizKey } from '../../content/quiz/model';
import type { Catalog, CatalogEntry } from '../../content/schema';
import { useAllBatches } from '../../data/batches';
import type { LiveSession } from '../../data/liveModel';
import { fetchAllResponses, useLiveResults, useLiveSession, useParticipants, useScores } from '../../data/liveSessions';
import type { LiveResponseDoc, LiveResult, LiveScore, Participant } from '../../data/schemas';
import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { Skeleton } from '../../ui/Skeleton';
import { InlineMarkdown } from '../quizzes/player/inputs';
import { catalogKeyLoader } from '../quizzes/sources';
import { liveAttempts, questionOf } from './hostScoring';
import { phaseKey } from './labels';
import { LiveChart } from './LiveChart';
import { QuizMissing } from './parts';
import styles from './Live.module.css';

/** A live session's results for instructors: every participant re-scored from their answers, per question, as CSV. */
export function LiveResultsPage() {
  const { sessionId = '' } = useParams();
  return (
    <RequireInstructor>
      <WithCatalog>{(catalog) => <Loader catalog={catalog} sessionId={sessionId} />}</WithCatalog>
    </RequireInstructor>
  );
}

function Loader({ catalog, sessionId }: { catalog: Catalog; sessionId: string }) {
  const live = useLiveSession(sessionId);
  const s = live.status === 'ready' ? live.data : null;
  const entry = useFreshEntry(catalog, s?.contentKey);
  if (live.status === 'loading' || entry.status === 'checking') return <Skeleton lines={8} height={20} />;
  if (!s) return <NotFound />;
  if (entry.status === 'missing') return <QuizMissing />;
  return <Results catalog={catalog} entry={entry.entry} session={s} />;
}

function Results({ catalog, entry, session: s }: { catalog: Catalog; entry: CatalogEntry; session: LiveSession }) {
  const { t } = useTranslation();
  usePageTitle(t('results.title', { title: s.title }));
  const item = useContentItem(catalog, entry, quizItemSchema);
  const [key, setKey] = useState<QuizKey | 'error'>();
  const [responses, setResponses] = useState<LiveResponseDoc[] | 'error'>();
  useEffect(() => {
    catalogKeyLoader(entry.id, catalog.version)().then(setKey, () => setKey('error'));
  }, [entry.id, catalog.version]);
  // Read once: during a session, reload the page for the latest answers.
  useEffect(() => {
    fetchAllResponses(s.id).then(setResponses, () => setResponses('error'));
  }, [s.id]);
  const participants = useParticipants(s.id);
  const scores = useScores(s.id);
  const results = useLiveResults(s.id);

  return (
    <>
      <Link to="/live" className={styles.back}>
        <ArrowLeft size={16} aria-hidden="true" />
        {t('live.sessions')}
      </Link>
      <h1>{t('results.title', { title: s.title })}</h1>
      {[item.status, participants.status, scores.status, results.status].includes('error') || key === 'error' || responses === 'error' ? (
        <p role="alert">{t('results.loadError')}</p>
      ) : item.status !== 'ready' || !key || !responses || participants.status !== 'ready' || scores.status !== 'ready' || results.status !== 'ready' ? (
        <Skeleton lines={8} />
      ) : (
        <ResultsView session={s} item={item.item} keyData={key} participants={participants.data} responses={responses} scores={scores.data} results={results.data} />
      )}
    </>
  );
}

function ResultsView({
  session: s,
  item,
  keyData,
  participants,
  responses,
  scores,
  results,
}: {
  session: LiveSession;
  item: QuizItem;
  keyData: QuizKey;
  participants: Participant[];
  responses: LiveResponseDoc[];
  scores: Record<string, LiveScore>;
  results: Record<string, LiveResult>;
}) {
  const { t, i18n } = useTranslation();
  const batches = useAllBatches();
  const batchName = (id: string) => (batches.status === 'ready' ? batches.data.find((b) => b.id === id)?.name : undefined) ?? id;
  const rows = useMemo(
    () => liveAttempts(item, keyData, s, participants, responses, scores).sort((a, b) => a.rank - b.rank),
    [item, keyData, s, participants, responses, scores],
  );
  const byUid = new Map(participants.map((p) => [p.uid, p]));
  const questions = s.questionIds.flatMap((id) => questionOf(item, id) ?? []).filter(isAnswerable);

  const download = () => {
    const header = [t('account.displayName'), t('live.batch'), t('live.rank'), t('live.pointsColumn'), t('results.score'), t('live.maxScore'), '%', ...questions.map((q, i) => `Q${i + 1} ${q.title}`)];
    const lines = rows.map((r) => {
      const p = byUid.get(r.uid);
      return [p?.displayName ?? r.uid, p ? batchName(p.batchId) : '', r.rank, r.livePoints, r.points, r.maxPoints, r.percent ?? '', ...questions.map((q) => scores[r.uid]?.points[q.id] ?? '')];
    });
    const csv = [header, ...lines].map((cells) => cells.map(csvCell).join(',')).join('\r\n');
    const url = URL.createObjectURL(new Blob(['﻿', csv], { type: 'text/csv;charset=utf-8' }));
    const a = Object.assign(document.createElement('a'), { href: url, download: `live-${s.contentKey.replace(/^quiz:/, '')}-${new Date(s.createdAt ?? Date.now()).toISOString().slice(0, 10)}.csv` });
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <>
      <p className={styles.muted}>
        {s.createdAt !== null && formatDateTime(s.createdAt, i18n.language)} · {t(phaseKey(s.phase))} · {s.batchIds.map(batchName).join(', ')}
      </p>
      <Card as="section" aria-labelledby="live-students" className={styles.hostCard}>
        <div className={styles.cardHeader}>
          <h2 id="live-students">{t('live.participants', { count: participants.length })}</h2>
          <Button size="s" icon={<Download size={16} />} onClick={download} disabled={!rows.length}>
            {t('live.csv')}
          </Button>
        </div>
        <div className={styles.tableScroll}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th scope="col">{t('live.rank')}</th>
                <th scope="col">{t('account.displayName')}</th>
                <th scope="col">{t('live.pointsColumn')}</th>
                <th scope="col">{t('results.score')}</th>
                <th scope="col">{t('live.answeredColumn')}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.uid}>
                  <td>{r.rank}</td>
                  <th scope="row">
                    {byUid.get(r.uid)?.displayName}
                    {byUid.get(r.uid)?.anonymous && <span className={styles.muted}> · {t('live.hiddenFromBoard')}</span>}
                  </th>
                  <td>{r.livePoints.toLocaleString(i18n.language)}</td>
                  <td>{r.percent === null ? '–' : `${r.points} / ${r.maxPoints} (${r.percent} %)`}</td>
                  <td>
                    {r.answered} / {r.answerable}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
      <Card as="section" aria-labelledby="live-questions" className={styles.hostCard}>
        <h2 id="live-questions">{t('results.questions')}</h2>
        <ol className={styles.finalQuestions}>
          {questions.map((q) => (
            <li key={q.id}>
              <h3>
                <InlineMarkdown text={q.title} />
              </h3>
              {results[q.id] ? <LiveChart question={q} result={results[q.id]!} /> : <p className={styles.muted}>{t('live.noResults')}</p>}
            </li>
          ))}
        </ol>
      </Card>
    </>
  );
}

/** One CSV cell; quoted when needed, and guarded against spreadsheet formulas. */
function csvCell(value: string | number): string {
  let text = String(value);
  if (/^[=+\-@]/.test(text) && typeof value === 'string') text = `'${text}`;
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}
