import { ArrowLeft, Download } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useParams } from 'react-router';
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
import { MarkdownImages } from '../../ui/Markdown';
import { Skeleton } from '../../ui/Skeleton';
import { quizImages } from '../quizzes/images';
import { InlineMarkdown } from '../quizzes/player/inputs';
import { groupKeyLoader } from '../quizzes/sources';
import { liveAttempts, questionOf } from './hostScoring';
import { phaseKey } from './labels';
import { downloadCsv, preferredSeparator } from '../../lib/csv';
import { LiveChart } from './LiveChart';
import { DeleteSessionButton, QuizMissing } from './parts';
import { useSession } from '../../data/session';
import { usesTeams } from '../../content/quiz/games';
import { BossView } from './boss';
import { RaceView } from './race';
import { TeamScores } from './teams';
import { BETS, calibration } from '../../content/quiz/live';
import { CalibrationLine } from '../quizzes/Calibration';

/** How often a participant was right at each bet. */
const calibrationOf = (r: { bets?: Record<string, number>; results: Record<string, { correct?: boolean }> }) =>
  calibration(Object.entries(r.bets ?? {}).map(([q, bet]) => ({ bet, correct: r.results[q]?.correct === true })));
import styles from './Live.module.css';
import { PersonName } from '../../ui/PersonName';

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
  const navigate = useNavigate();
  const session = useSession();
  const mine = session.status === 'signedIn' && session.user.uid === s.hostUid;
  const item = useContentItem(catalog, entry, quizItemSchema);
  const [key, setKey] = useState<QuizKey | 'error'>();
  const [responses, setResponses] = useState<LiveResponseDoc[] | 'error'>();
  useEffect(() => {
    groupKeyLoader(catalog, entry)().then(setKey, () => setKey('error'));
  }, [catalog, entry]);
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
      <div className={styles.cardHeader}>
        <h1>{t('results.title', { title: s.title })}</h1>
        {mine && <DeleteSessionButton session={s} onDeleted={() => void navigate('/live')} />}
      </div>
      {[item.status, participants.status, scores.status, results.status].includes('error') || key === 'error' || responses === 'error' ? (
        <p role="alert">{t('results.loadError')}</p>
      ) : item.status !== 'ready' || !key || !responses || participants.status !== 'ready' || scores.status !== 'ready' || results.status !== 'ready' ? (
        <Skeleton lines={8} />
      ) : (
        <MarkdownImages.Provider value={quizImages(item.item)}>
          <ResultsView session={s} item={item.item} keyData={key} participants={participants.data} responses={responses} scores={scores.data} results={results.data} />
        </MarkdownImages.Provider>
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
    const teamName = (uid: string) => s.teams.find((x) => x.id === s.teamOf[uid])?.name ?? '';
    const betCells = (r: (typeof rows)[number]) => {
      const c = calibrationOf(r);
      return [...BETS].reverse().map((bet) => (c[bet]?.n ? `${c[bet]!.c}/${c[bet]!.n}` : ''));
    };
    const header = [
      t('account.displayName'),
      t('guest.column'),
      t('live.batch'),
      ...(s.teams.length ? [t('live.teamColumn')] : []),
      ...(s.settings.bets ? [...BETS].reverse().map((bet) => t('bets.csvColumn', { label: t(`bets.levels.${bet}`) })) : []),
      t('live.rank'), t('live.pointsColumn'), t('results.score'), t('live.maxScore'), '%', ...questions.map((q, i) => `Q${i + 1} ${q.title}`)];
    const lines = rows.map((r) => {
      const p = byUid.get(r.uid);
      return [p?.displayName ?? r.uid, p?.guest ? t('guest.yes') : '', p?.batchId ? batchName(p.batchId) : p ? t('live.fromLink') : '', ...(s.teams.length ? [teamName(r.uid)] : []), ...(s.settings.bets ? betCells(r) : []), r.rank, r.livePoints, r.points, r.maxPoints, r.percent ?? '', ...questions.map((q) => scores[r.uid]?.points[q.id] ?? '')];
    });
    downloadCsv(`live-${s.contentKey.replace(/^quiz:/, '')}-${new Date(s.createdAt ?? Date.now()).toISOString().slice(0, 10)}.csv`, [header, ...lines], preferredSeparator(i18n.language));
  };

  return (
    <>
      <p className={styles.muted}>
        {s.createdAt !== null && formatDateTime(s.createdAt, i18n.language)} · {t(phaseKey(s.phase))} · {s.batchIds.map(batchName).join(', ')}
      </p>
      {usesTeams(s.settings.game?.mode) && s.teams.length > 0 && (
        <Card as="section" aria-labelledby="live-teams" className={styles.hostCard}>
          <h2 id="live-teams">{t('live.teamStandings')}</h2>
          {s.game.race ? <RaceView session={s} /> : <TeamScores session={s} large />}
        </Card>
      )}
      {s.game.boss && (
        <Card className={styles.hostCard}>
          <BossView session={s} />
        </Card>
      )}
      {s.settings.bets && (
        <Card as="section" aria-labelledby="live-bets" className={styles.hostCard}>
          <h2 id="live-bets">{t('bets.classTitle')}</h2>
          <CalibrationLine calibration={calibration(rows.flatMap((r) => Object.entries(r.bets ?? {}).map(([q, bet]) => ({ bet, correct: r.results[q]?.correct === true }))))} />
        </Card>
      )}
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
                {s.teams.length > 0 && <th scope="col">{t('live.teamColumn')}</th>}
                {s.settings.bets && <th scope="col">{t('bets.column')}</th>}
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
                    <PersonName name={byUid.get(r.uid)?.displayName ?? ''} guest={byUid.get(r.uid)?.guest} />
                    {byUid.get(r.uid)?.anonymous && <span className={styles.muted}> · {t('live.hiddenFromBoard')}</span>}
                  </th>
                  {s.teams.length > 0 && <td>{s.teams.find((x) => x.id === s.teamOf[r.uid])?.name ?? '–'}</td>}
                  {s.settings.bets && (
                    <td>
                      {[...BETS]
                        .reverse()
                        .filter((bet) => calibrationOf(r)[bet]?.n)
                        .map((bet) => `×${bet} ${calibrationOf(r)[bet]!.c}/${calibrationOf(r)[bet]!.n}`)
                        .join(' · ') || '–'}
                    </td>
                  )}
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
