import { ArrowRight, MonitorPlay, Plus, Square, TimerOff } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router';
import { usePageTitle } from '../../app/usePageTitle';
import { formatCountdown } from '../../catalog/assignmentText';
import { leaderboard } from '../../content/quiz/live';
import { usesTeams } from '../../content/quiz/games';
import { isAnswerable } from '../../content/quiz/model';
import { closesAt } from '../../data/liveModel';
import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { FormError } from '../../ui/Field';
import { useSession } from '../../data/session';
import { useNow } from '../../ui/useNow';
import { InlineMarkdown } from '../quizzes/player/inputs';
import { EXTEND_SEC, HostFrame, type HostActions, type HostContext } from './HostFrame';
import { questionOf } from './hostScoring';
import { phaseKey, useActionLabel } from './labels';
import { Leaderboard, QnaPanel } from './parts';
import { BoardHostPanel, BoardSetup } from './board';
import { BossView } from './boss';
import { RaceView } from './race';
import { TeamScores, TeamSetup } from './teams';
import { LiveAv } from './av/LiveAv';
import styles from './Live.module.css';
import { PersonName } from '../../ui/PersonName';

/** Controls for the host's own laptop or phone: the steps, time, who hasn't answered, Q&A. */
export function HostPage() {
  const { sessionId = '' } = useParams();
  return <HostFrame sessionId={sessionId}>{(ctx, actions) => <Controls ctx={ctx} actions={actions} />}</HostFrame>;
}

function Controls({ ctx, actions }: { ctx: HostContext; actions: HostActions }) {
  const { t } = useTranslation();
  const { session: s } = ctx;
  usePageTitle(t('live.hostTitle', { title: s.title }));
  const now = useNow(500);
  const label = useActionLabel(actions.next);
  const q = questionOf(ctx.item, s.questionId);
  const deadline = closesAt(s);
  const answered = new Set(ctx.responses.map((r) => r.uid));
  const waiting = ctx.participants.filter((p) => !answered.has(p.uid));
  const totals = Object.fromEntries(ctx.participants.map((p) => [p.uid, ctx.scores[p.uid]?.total ?? 0]));
  const players = Object.fromEntries(ctx.participants.map((p) => [p.uid, { name: p.displayName, anonymous: false, guest: p.guest }]));

  const session = useSession();
  const myName = session.status === 'signedIn' ? session.profile?.displayName || session.user.displayName : '';

  const end = () => {
    if (window.confirm(t('live.confirmEnd'))) actions.end();
  };

  return (
    <LiveAv session={s} name={myName || t('liveAv.host')} host>
      <h1>{s.title}</h1>
      <p className={styles.muted}>
        {t(phaseKey(s.phase))} · {t('live.joined', { count: ctx.participants.length })} ·{' '}
        <Link to={`/live/${s.id}/present`} target="_blank" rel="noopener">
          <MonitorPlay size={14} aria-hidden="true" /> {t('live.presenterView')}
        </Link>
        {s.phase === 'ended' && (
          <>
            {' · '}
            <Link to={`/live/${s.id}/results`}>{t('live.toResults')}</Link>
          </>
        )}
      </p>

      <Card as="section" aria-labelledby="host-now" className={styles.hostCard}>
        <h2 id="host-now">
          {q ? (
            <>
              {t('quiz.counter', { n: s.questionIndex + 1, total: s.questionIds.length })}: <InlineMarkdown text={q.title} />
            </>
          ) : (
            t(phaseKey(s.phase))
          )}
        </h2>
        {q && isAnswerable(q) && (s.phase === 'open' || s.phase === 'closed') && (
          <p>
            {deadline !== null && (
              <>
                <span role="timer" className={styles.countdownSmall}>
                  {formatCountdown(Math.max(0, deadline - now))}
                </span>{' '}
                ·{' '}
              </>
            )}
            {t('live.answeredBy', { answered: ctx.responses.length, total: ctx.participants.length })}
          </p>
        )}
        <div className={styles.hostButtons}>
          {actions.next && actions.next.kind !== 'end' && (
            <Button variant="primary" icon={<ArrowRight size={18} />} onClick={actions.advance} disabled={actions.pending}>
              {label}
            </Button>
          )}
          {s.phase === 'open' && q && isAnswerable(q) && (
            <>
              <Button icon={<Plus size={18} />} onClick={actions.extend} disabled={actions.pending || s.questionTimeSec === null}>
                {t('live.extend', { seconds: EXTEND_SEC })}
              </Button>
              <Button icon={<TimerOff size={18} />} onClick={actions.close} disabled={actions.pending}>
                {t('live.action.close')}
              </Button>
            </>
          )}
          {s.phase !== 'ended' && (
            <Button variant={s.phase === 'final' ? 'primary' : 'ghost'} icon={<Square size={18} />} onClick={end} disabled={actions.pending}>
              {t('live.action.end')}
            </Button>
          )}
        </div>
        <FormError>{actions.error}</FormError>
        <p className={styles.muted}>{t('live.keyboardHint')}</p>
      </Card>

      {s.phase === 'open' && q && isAnswerable(q) && (
        <Card as="section" aria-labelledby="host-waiting" className={styles.hostCard}>
          <h2 id="host-waiting">{t('live.notAnswered', { count: waiting.length })}</h2>
          <ul className={styles.names}>
            {waiting.map((p) => (
              <li key={p.uid}>
                <PersonName name={p.displayName} guest={p.guest} />
              </li>
            ))}
          </ul>
        </Card>
      )}

      {s.phase === 'lobby' && (
        <Card as="section" aria-labelledby="host-joined" className={styles.hostCard}>
          <h2 id="host-joined">{t('live.joined', { count: ctx.participants.length })}</h2>
          <ul className={styles.names}>
            {ctx.participants.map((p) => (
              <li key={p.uid}>
                <PersonName name={p.displayName} guest={p.guest} />
              </li>
            ))}
          </ul>
        </Card>
      )}

      {s.settings.game?.mode === 'board' && s.phase === 'lobby' && (!s.game.board || s.game.board.stage === 'setup') && (
        <Card className={styles.hostCard}>
          <BoardSetup session={s} item={ctx.item} />
        </Card>
      )}

      {s.settings.game?.mode === 'board' && s.phase !== 'ended' && s.phase !== 'final' && (
        <Card className={styles.hostCard}>
          <BoardHostPanel session={s} commands={actions.board} pending={actions.pending} />
        </Card>
      )}

      {usesTeams(s.settings.game?.mode) && s.phase !== 'ended' && (
        <Card className={styles.hostCard}>
          <TeamSetup session={s} participants={ctx.participants} secrets={ctx.teamSecrets} />
        </Card>
      )}

      {usesTeams(s.settings.game?.mode) && s.teams.length > 0 && s.questionIndex >= 0 && (
        <Card as="section" aria-labelledby="host-team-standings" className={styles.hostCard}>
          <h2 id="host-team-standings">{t('live.teamStandings')}</h2>
          {s.game.race ? <RaceView session={s} /> : <TeamScores session={s} />}
        </Card>
      )}

      {s.game.boss && (
        <Card className={styles.hostCard}>
          <BossView session={s} />
        </Card>
      )}

      {s.questionIndex >= 0 && (
        <Card as="section" aria-labelledby="host-standings" className={styles.hostCard}>
          <h2 id="host-standings">{t('live.standings')}</h2>
          <Leaderboard entries={leaderboard(totals, players)} />
        </Card>
      )}

      {s.settings.qna && (
        <Card className={styles.hostCard}>
          <QnaPanel sessionId={s.id} mode="host" />
        </Card>
      )}
    </LiveAv>
  );
}
