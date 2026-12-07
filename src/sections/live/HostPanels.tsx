import { useTranslation } from 'react-i18next';
import { leaderboard } from '../../content/quiz/live';
import { usesTeams } from '../../content/quiz/games';
import { isAnswerable } from '../../content/quiz/model';
import { Card } from '../../ui/Card';
import { PersonName } from '../../ui/PersonName';
import { QrCode } from '../../ui/QrCode';
import type { HostActions, HostContext } from './HostFrame';
import { questionOf } from './hostScoring';
import { liveJoinUrl } from './joinLink';
import { Leaderboard, QnaPanel } from './parts';
import { BoardHostPanel, BoardSetup } from './board';
import { BossView } from './boss';
import { RaceView } from './race';
import { TeamScores, TeamSetup } from './teams';
import { ParticipantList } from './Moderation';
import styles from './Live.module.css';

/**
 * The host's panels below the steps: who hasn't answered, the board, teams, standings and Q&A.
 * On the host's page, and beside the stage in the presenter view (`onStage`: without what the
 * stage shows anyway).
 */
export function HostPanels({ ctx, actions, onStage }: { ctx: HostContext; actions: HostActions; onStage?: boolean }) {
  const { t } = useTranslation();
  const { session: s } = ctx;
  const q = questionOf(ctx.item, s.questionId);
  const answered = new Set(ctx.responses.map((r) => r.uid));
  const waiting = ctx.participants.filter((p) => !answered.has(p.uid));
  const totals = Object.fromEntries(ctx.participants.map((p) => [p.uid, ctx.scores[p.uid]?.total ?? 0]));
  const players = Object.fromEntries(ctx.participants.map((p) => [p.uid, { name: p.displayName, anonymous: false, guest: p.guest }]));

  return (
    <>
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

      {s.phase === 'lobby' && !onStage && (
        <Card as="section" aria-labelledby="host-joined" className={styles.hostCard}>
          <h2 id="host-joined">{t('live.joined', { count: ctx.participants.length })}</h2>
          <div className={styles.hostQr}>
            <QrCode value={liveJoinUrl(s.id)} label={t('live.qrLabel')} size={128} />
            <p>
              {t('live.joinLinkHint')} <a href={liveJoinUrl(s.id)}>{liveJoinUrl(s.id)}</a>
            </p>
          </div>
          <ParticipantList session={s} participants={ctx.participants} />
        </Card>
      )}

      {s.phase !== 'lobby' && s.phase !== 'ended' && !onStage && (
        <Card as="section" className={styles.hostCard}>
          <details>
            <summary>{t('live.joined', { count: ctx.participants.length })}</summary>
            <ParticipantList session={s} participants={ctx.participants} />
          </details>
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

      {!onStage && usesTeams(s.settings.game?.mode) && s.teams.length > 0 && s.questionIndex >= 0 && (
        <Card as="section" aria-labelledby="host-team-standings" className={styles.hostCard}>
          <h2 id="host-team-standings">{t('live.teamStandings')}</h2>
          {s.game.race ? <RaceView session={s} /> : <TeamScores session={s} />}
        </Card>
      )}

      {s.game.boss && !onStage && (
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
    </>
  );
}
