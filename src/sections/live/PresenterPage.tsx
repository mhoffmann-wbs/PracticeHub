import { ArrowRight, Check, CircleStop, Expand, ExternalLink, MessageCircleQuestion, Mic, MicOff, Plus, Video, Volume2, VolumeX, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { TFunction } from 'i18next';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router';
import { usePageTitle } from '../../app/usePageTitle';
import { formatCountdown } from '../../catalog/assignmentText';
import { usesTeams } from '../../content/quiz/games';
import { leaderboard, rankings } from '../../content/quiz/live';
import { teamRanks } from '../../content/quiz/teams';
import { isAnswerable, type ItemQuestion } from '../../content/quiz/model';
import { closesAtLocal } from '../../data/liveModel';
import { useSession } from '../../data/session';
import { Button } from '../../ui/Button';
import { useConfirm } from '../../ui/Confirm';
import { Select } from '../../ui/Field';
import { Markdown } from '../../ui/Markdown';
import { QrCode } from '../../ui/QrCode';
import { useNow } from '../../ui/useNow';
import { InlineMarkdown } from '../quizzes/player/inputs';
import { HostFrame, EXTEND_SEC, type HostActions, type HostContext } from './HostFrame';
import { questionOf } from './hostScoring';
import { CHART_LOOKS, LiveChart, useChartLook, type ChartLook } from './LiveChart';
import { FloatingReactions, Leaderboard, QnaPanel } from './parts';
import { liveJoinUrl } from './joinLink';
import { LiveAv } from './av/LiveAv';
import { usePresenterCamera, usePresenterMic } from './av/PresenterCamera';
import { useActionLabel } from './labels';
import { useCountdownSounds, useSoundOn, useSoundSetting } from './sounds';
import { PresenterBoard, showsBoard, TileResult } from './board';
import { BingoWinners } from './bingo';
import { BossView } from './boss';
import { RaceView } from './race';
import { CalibrationLine } from '../quizzes/Calibration';
import { TeamScores, TeamTag } from './teams';
import styles from './Live.module.css';
import { PersonName } from '../../ui/PersonName';

/**
 * The projector view: big question, countdown, results, leaderboard, reactions and Q&A, with
 * everything the host needs (steps, time, the host's panels, voice, video and chat), so it is the
 * only page the host has to open.
 */
export function PresenterPage() {
  const { sessionId = '' } = useParams();
  return <HostFrame sessionId={sessionId}>{(ctx, actions) => <WithRoom ctx={ctx} actions={actions} />}</HostFrame>;
}

function WithRoom({ ctx, actions }: { ctx: HostContext; actions: HostActions }) {
  const { t } = useTranslation();
  const session = useSession();
  const myName = session.status === 'signedIn' ? session.profile?.displayName || session.user.displayName : '';
  return (
    <LiveAv session={ctx.session} name={myName || t('liveAv.host')} host startOpen={false}>
      <Presenter ctx={ctx} actions={actions} />
    </LiveAv>
  );
}

function Presenter({ ctx, actions }: { ctx: HostContext; actions: HostActions }) {
  const { t } = useTranslation();
  const { session: s, item } = ctx;
  usePageTitle(t('live.presenterTitle', { title: s.title }));
  const stage = useRef<HTMLDivElement>(null);
  // Beside the stage: the Q&A as the class sees it. The host's own panels are on the controls page
  // (another tab or device), so nothing private reaches the shared screen.
  const [aside, setAside] = useState<'qna' | null>(null);
  const toggleAside = (which: 'qna') => setAside((now) => (now === which ? null : which));
  const camera = usePresenterCamera();
  const mic = usePresenterMic();
  const [sounds, setSounds] = useSoundSetting();
  const [look, setLook] = useChartLook();
  const label = useActionLabel(actions.next, s);
  const teams = usesTeams(s.settings.game?.mode) && s.teams.length > 0;
  useSoundOn(sounds, `${s.phase}|${s.questionId}`, s.phase === 'open' ? 'start' : s.phase === 'revealed' ? 'reveal' : s.phase === 'final' ? 'win' : null);
  useCountdownSounds(sounds, closesAtLocal(s));
  const confirm = useConfirm();
  const end = async () => {
    if (await confirm(t('live.confirmEnd'), { confirmLabel: t('ui.end'), danger: true })) actions.end();
  };

  // Keyboard (and presentation clickers, which send PageDown): next, more time, Q&A, full screen.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest('input, textarea, select, button, a') || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === ' ' || e.key === 'ArrowRight' || e.key === 'PageDown' || e.key === 'Enter') {
        e.preventDefault();
        actions.advance();
      } else if (e.key === '+') actions.extend();
      else if (e.key === 'q' && s.settings.qna) toggleAside('qna');
      else if (e.key === 'f') void toggleFullscreen(stage.current);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const q = questionOf(item, s.questionId);
  return (
    <div ref={stage} className={styles.stage}>
      <header className={styles.stageBar}>
        <h1 className={styles.stageTitle}>{s.title}</h1>
        <span className={styles.muted}>{t('live.joined', { count: ctx.participants.length })}</span>
        <div className={styles.stageActions}>
          {s.phase === 'open' && s.questionTimeSec !== null && (
            <Button size="s" icon={<Plus size={16} />} onClick={actions.extend} disabled={actions.pending}>
              {t('live.extend', { seconds: EXTEND_SEC })}
            </Button>
          )}
          {s.settings.qna && (
            <Button size="s" icon={<MessageCircleQuestion size={16} />} aria-pressed={aside === 'qna'} onClick={() => toggleAside('qna')}>
              {t('live.qna')}
            </Button>
          )}
          <Button size="s" icon={sounds ? <Volume2 size={16} /> : <VolumeX size={16} />} aria-pressed={sounds} onClick={() => setSounds(!sounds)}>
            {t('live.sounds')}
          </Button>
          {mic.available && (
            <Button size="s" icon={mic.on ? <Mic size={16} /> : <MicOff size={16} />} aria-pressed={mic.on} onClick={mic.toggle}>
              {t('liveAv.presenterMic')}
            </Button>
          )}
          <Button size="s" icon={<Video size={16} />} aria-pressed={camera.on} onClick={camera.toggle}>
            {t('liveAv.presenterCamera')}
          </Button>
          <Select aria-label={t('live.chartLook')} className={styles.lookSelect} value={look} onChange={(e) => setLook(e.target.value as ChartLook)}>
            {CHART_LOOKS.map((l) => (
              <option key={l} value={l}>
                {t(`live.chartLooks.${l}`)}
              </option>
            ))}
          </Select>
          <Button size="s" icon={<Expand size={16} />} onClick={() => void toggleFullscreen(stage.current)}>
            {t('live.fullscreen')}
          </Button>
          <Link to={`/live/${s.id}/host`} className={styles.stageLink} target="_blank" rel="noopener">
            {/* Team games: the teams are made on the controls page, before the quiz starts. */}
            <ExternalLink size={16} aria-hidden="true" /> {usesTeams(s.settings.game?.mode) && s.phase === 'lobby' && !s.teams.length ? t('live.makeTeamsThere') : t('live.hostPage')}
          </Link>
          {s.phase !== 'ended' && actions.next?.kind !== 'end' && (
            <Button size="s" variant="ghost" icon={<CircleStop size={16} />} onClick={end} disabled={actions.pending}>
              {t('live.action.end')}
            </Button>
          )}
          {actions.next && (
            <Button variant="primary" size="s" icon={<ArrowRight size={16} />} onClick={actions.advance} disabled={actions.pending}>
              {label}
            </Button>
          )}
        </div>
      </header>
      {actions.error && <p role="alert">{actions.error}</p>}
      {teams && s.phase !== 'lobby' && s.phase !== 'final' && s.phase !== 'ended' && <TeamScores session={s} />}

      <div className={styles.stageBody} data-with-aside={aside || undefined}>
        <div className={styles.stageMain}>
          {showsBoard(s) ? (
            <PresenterBoard session={s} />
          ) : (
            <>
              {s.phase === 'lobby' && <Lobby ctx={ctx} />}
              {(s.phase === 'open' || s.phase === 'closed' || s.phase === 'revealed') && q && <QuestionStage ctx={ctx} question={q} look={look} />}
            </>
          )}
          {(s.phase === 'final' || s.phase === 'ended') && <Final ctx={ctx} look={look} />}
        </div>
        {aside === 'qna' && (
          <aside className={styles.stageAside}>
            <QnaPanel sessionId={s.id} mode="projector" />
          </aside>
        )}
      </div>
      {s.settings.reactions && s.phase !== 'ended' && <FloatingReactions sessionId={s.id} />}
      {camera.view}
    </div>
  );
}

async function toggleFullscreen(el: HTMLElement | null) {
  if (document.fullscreenElement) await document.exitFullscreen().catch(() => undefined);
  else await el?.requestFullscreen().catch(() => undefined);
}

function Lobby({ ctx }: { ctx: HostContext }) {
  const { t } = useTranslation();
  const url = `${location.origin}${location.pathname}`;
  return (
    <div className={styles.lobby}>
      <div className={styles.joinQr}>
        <QrCode value={liveJoinUrl(ctx.session.id)} label={t('live.qrLabel')} size={280} />
      </div>
      {/* A public session (step 39) is joined from its own link, without an account. */}
      <p className={styles.bigText}>{ctx.session.public ? t('live.joinHintPublic') : t('live.joinHint')}</p>
      <p className={styles.joinUrl}>{ctx.session.public ? liveJoinUrl(ctx.session.id) : url}</p>
      <h2>{t('live.joined', { count: ctx.participants.length })}</h2>
      {ctx.session.teams.length > 0 ? (
        <div className={styles.teamGrid}>
          {ctx.session.teams.map((team) => (
            <div key={team.id}>
              <TeamTag team={team} />
              <ul className={styles.names}>
                {ctx.participants
                  .filter((p) => ctx.session.teamOf[p.uid] === team.id)
                  .map((p) => (
                    <li key={p.uid}>{p.anonymous ? t('live.anonymous') : <PersonName name={p.displayName} guest={p.guest} />}</li>
                  ))}
              </ul>
            </div>
          ))}
        </div>
      ) : (
        <ul className={styles.names}>
          {ctx.participants.map((p) => (
            <li key={p.uid}>{p.anonymous ? t('live.anonymous') : <PersonName name={p.displayName} guest={p.guest} />}</li>
          ))}
        </ul>
      )}
    </div>
  );
}

function QuestionStage({ ctx, question, look }: { ctx: HostContext; question: ItemQuestion; look: ChartLook }) {
  const { t } = useTranslation();
  const { session: s } = ctx;
  const now = useNow(250);
  const deadline = closesAtLocal(s);
  const result = ctx.results[question.id];
  const revealed = s.phase === 'revealed' && result;
  const board = s.settings.leaderboard && result?.leaderboard;

  return (
    <section className={styles.questionStage} aria-labelledby="stage-question" data-revealed={revealed || undefined}>
      <p className={styles.counter}>{tileLabel(s, t) ?? t('quiz.counter', { n: s.questionIndex + 1, total: s.questionIds.length })}</p>
      <h2 id="stage-question" className={styles.stageQuestion}>
        <InlineMarkdown text={question.title} />
      </h2>
      {question.body && !revealed && <Markdown source={question.body} />}
      {!revealed && s.settings.game?.mode !== 'bingo' && (question.type === 'single' || question.type === 'multi' || question.type === 'rank') && (
        <AnswerTiles texts={(question.type === 'rank' ? question.items : question.options).map((o) => o.text)} />
      )}
      {isAnswerable(question) && !revealed && (
        <p className={styles.stageStatus}>
          {s.phase === 'open' && deadline !== null && (
            <span role="timer" className={styles.countdown} data-low={deadline - now < 5000 || undefined}>
              {formatCountdown(Math.max(0, deadline - now))}
            </span>
          )}
          {s.phase === 'closed' && <strong>{t('live.timeUp')}</strong>}
          <span>{t('live.answeredBy', { answered: ctx.responses.length, total: ctx.participants.length })}</span>
        </p>
      )}
      <TileResult session={s} />
      {revealed && <BingoWinners session={s} participants={ctx.participants} questionId={question.id} />}
      {revealed && <RaceView session={s} large />}
      {s.game.boss && <BossView session={s} large={!!revealed} />}
      {revealed && s.game.rounds[question.id] && (
        <ul className={styles.teamRounds} aria-label={t('live.teamAnswers')}>
          {s.teams.map((team) => {
            const round = s.game.rounds[question.id]?.[team.id];
            if (!round) return null;
            return (
              <li key={team.id} data-correct={round.correct || undefined}>
                <TeamTag team={team} /> {round.correct ? <Check size={20} aria-label={t('live.teamRight')} role="img" /> : <X size={20} aria-label={t('live.teamWrong')} role="img" />}{' '}
                <span className={styles.muted}>{round.vote === null && round.answered > 0 ? t('live.teamTie') : t('live.teamAnswered', { answered: round.answered, members: round.members })}</span>
              </li>
            );
          })}
        </ul>
      )}
      {revealed && result.stats.bets && (
        <div className={styles.betSplit}>
          <CalibrationLine calibration={result.stats.bets} />
        </div>
      )}
      {revealed && (
        <div className={board ? styles.revealGrid : undefined}>
          <LiveChart question={question} result={result} look={look} large />
          {board && (
            <div>
              <h3>{t('live.leaderboard')}</h3>
              <Leaderboard entries={board.slice(0, 5)} />
            </div>
          )}
        </div>
      )}
    </section>
  );
}

/** The answers as same-sized tiles, lettered as in the results; long ones in smaller text. */
function AnswerTiles({ texts }: { texts: string[] }) {
  const longest = Math.max(0, ...texts.map((x) => x.length));
  const length = longest > 140 ? 'longer' : longest > 60 ? 'long' : undefined;
  // Two columns, or three for three answers (and for five or more short ones).
  const columns = texts.length === 3 || (texts.length >= 5 && !length) ? 3 : 2;
  return (
    <ol className={styles.stageOptions} data-length={length} style={{ ['--columns' as string]: columns }}>
      {texts.map((text, i) => (
        <li key={i}>
          <InlineMarkdown text={text} />
        </li>
      ))}
    </ol>
  );
}

/** On a board: the tile's column and value, or "Final question". */
function tileLabel(s: HostContext['session'], t: TFunction): string | undefined {
  const b = s.game.board;
  if (!b) return undefined;
  if (b.stage === 'final' || (b.stage === 'done' && b.final === s.questionId)) return t('board.finalQuestionLabel');
  if (!b.tile) return undefined;
  const column = b.columns.find((c) => c.tiles.includes(b.tile!.q));
  return `${column?.name ?? ''} · ${b.tile.value}${b.tile.wager ? ` · ${t('board.wagerTile')}` : ''}`;
}

/** "X wins!", or the teams that share first place. */
function winnersText(s: HostContext['session'], t: TFunction): string {
  const ranks = teamRanks(s.game.scores, s.teams);
  const winners = s.teams.filter((team) => ranks[team.id] === 1).map((team) => team.name);
  return winners.length === 1 ? t('live.teamWins', { team: winners[0] }) : t('live.teamsTie', { teams: winners.join(' & ') });
}

function Final({ ctx, look }: { ctx: HostContext; look: ChartLook }) {
  const { t } = useTranslation();
  const { session: s, item } = ctx;
  const totals = Object.fromEntries(ctx.participants.map((p) => [p.uid, ctx.scores[p.uid]?.total ?? 0]));
  const players = Object.fromEntries(ctx.participants.map((p) => [p.uid, { name: p.displayName, anonymous: p.anonymous, guest: p.guest }]));
  const ranks = rankings(totals);
  const questions = s.questionIds.flatMap((id) => questionOf(item, id) ?? []).filter(isAnswerable);
  return (
    <section className={styles.final} aria-labelledby="final-title">
      <h2 id="final-title" className={styles.stageQuestion}>
        {s.phase === 'ended' ? t('live.ended') : t('live.finalResults')}
      </h2>
      {s.teams.length > 0 && usesTeams(s.settings.game?.mode) && (
        <>
          <p className={styles.bigText}>{winnersText(s, t)}</p>
          {s.game.race ? <RaceView session={s} large /> : <TeamScores session={s} large />}
        </>
      )}
      {s.game.boss && <BossView session={s} large />}
      {s.game.bingo && <BingoWinners session={s} participants={ctx.participants} />}
      {s.settings.leaderboard ? (
        <Leaderboard entries={leaderboard(totals, players)} podium />
      ) : (
        <p className={styles.bigText}>{t('live.thanks', { count: Object.keys(ranks).length })}</p>
      )}
      {s.phase === 'ended' && (
        <p>
          <Link to={`/live/${s.id}/results`}>{t('live.toResults')}</Link>
        </p>
      )}
      <ol className={styles.finalQuestions}>
        {questions.map((q) => (
          <li key={q.id}>
            <h3>
              <InlineMarkdown text={q.title} />
            </h3>
            {ctx.results[q.id] ? <LiveChart question={q} result={ctx.results[q.id]!} look={look} /> : <p className={styles.muted}>{t('live.noResults')}</p>}
          </li>
        ))}
      </ol>
    </section>
  );
}
