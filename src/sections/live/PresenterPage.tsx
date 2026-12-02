import { ArrowRight, Check, Expand, MessageCircleQuestion, Plus, SlidersHorizontal, Video, Volume2, VolumeX, X } from 'lucide-react';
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
import { closesAt } from '../../data/liveModel';
import { Button } from '../../ui/Button';
import { Markdown } from '../../ui/Markdown';
import { useNow } from '../../ui/useNow';
import { InlineMarkdown } from '../quizzes/player/inputs';
import { HostFrame, EXTEND_SEC, type HostActions, type HostContext } from './HostFrame';
import { questionOf } from './hostScoring';
import { LiveChart } from './LiveChart';
import { FloatingReactions, Leaderboard, QnaPanel } from './parts';
import { PresenterCamera } from './av/PresenterCamera';
import { useActionLabel } from './labels';
import { useSoundOn, useSoundSetting } from './sounds';
import { PresenterBoard, showsBoard, TileResult } from './board';
import { BingoWinners } from './bingo';
import { BossView } from './boss';
import { RaceView } from './race';
import { CalibrationLine } from '../quizzes/Calibration';
import { TeamScores, TeamTag } from './teams';
import styles from './Live.module.css';
import { PersonName } from '../../ui/PersonName';

/** The projector view: big question, countdown, results, leaderboard, reactions and Q&A. */
export function PresenterPage() {
  const { sessionId = '' } = useParams();
  return <HostFrame sessionId={sessionId}>{(ctx, actions) => <Presenter ctx={ctx} actions={actions} />}</HostFrame>;
}

function Presenter({ ctx, actions }: { ctx: HostContext; actions: HostActions }) {
  const { t } = useTranslation();
  const { session: s, item } = ctx;
  usePageTitle(t('live.presenterTitle', { title: s.title }));
  const stage = useRef<HTMLDivElement>(null);
  const [showQna, setShowQna] = useState(false);
  const [camera, setCamera] = useState(false);
  const [sounds, setSounds] = useSoundSetting();
  const label = useActionLabel(actions.next);
  const teams = usesTeams(s.settings.game?.mode) && s.teams.length > 0;
  useSoundOn(sounds, `${s.phase}|${s.questionId}`, s.phase === 'open' ? 'start' : s.phase === 'revealed' ? 'reveal' : s.phase === 'final' ? 'win' : null);

  // Keyboard (and presentation clickers, which send PageDown): next, more time, Q&A, full screen.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest('input, textarea, select, button, a') || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === ' ' || e.key === 'ArrowRight' || e.key === 'PageDown' || e.key === 'Enter') {
        e.preventDefault();
        actions.advance();
      } else if (e.key === '+') actions.extend();
      else if (e.key === 'q' && s.settings.qna) setShowQna((v) => !v);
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
            <Button size="s" icon={<MessageCircleQuestion size={16} />} aria-pressed={showQna} onClick={() => setShowQna((v) => !v)}>
              {t('live.qna')}
            </Button>
          )}
          <Button size="s" icon={sounds ? <Volume2 size={16} /> : <VolumeX size={16} />} aria-pressed={sounds} onClick={() => setSounds(!sounds)}>
            {t('live.sounds')}
          </Button>
          <Button size="s" icon={<Video size={16} />} aria-pressed={camera} onClick={() => setCamera((v) => !v)}>
            {t('liveAv.presenterCamera')}
          </Button>
          <Button size="s" icon={<Expand size={16} />} onClick={() => void toggleFullscreen(stage.current)}>
            {t('live.fullscreen')}
          </Button>
          <Link to={`/live/${s.id}/host`} className={styles.stageLink} target="_blank" rel="noopener">
            <SlidersHorizontal size={16} aria-hidden="true" /> {t('live.hostControls')}
          </Link>
          {actions.next && (
            <Button variant="primary" size="s" icon={<ArrowRight size={16} />} onClick={actions.advance} disabled={actions.pending}>
              {label}
            </Button>
          )}
        </div>
      </header>
      {actions.error && <p role="alert">{actions.error}</p>}
      {teams && s.phase !== 'lobby' && s.phase !== 'final' && s.phase !== 'ended' && <TeamScores session={s} />}

      <div className={styles.stageBody} data-with-aside={showQna || undefined}>
        <div className={styles.stageMain}>
          {showsBoard(s) ? (
            <PresenterBoard session={s} />
          ) : (
            <>
              {s.phase === 'lobby' && <Lobby ctx={ctx} />}
              {(s.phase === 'open' || s.phase === 'closed' || s.phase === 'revealed') && q && <QuestionStage ctx={ctx} question={q} />}
            </>
          )}
          {(s.phase === 'final' || s.phase === 'ended') && <Final ctx={ctx} />}
        </div>
        {showQna && (
          <aside className={styles.stageAside}>
            <QnaPanel sessionId={s.id} mode="projector" />
          </aside>
        )}
      </div>
      {s.settings.reactions && s.phase !== 'ended' && <FloatingReactions sessionId={s.id} />}
      {camera && <PresenterCamera />}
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
      <p className={styles.bigText}>{t('live.joinHint')}</p>
      <p className={styles.joinUrl}>{url}</p>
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

function QuestionStage({ ctx, question }: { ctx: HostContext; question: ItemQuestion }) {
  const { t } = useTranslation();
  const { session: s } = ctx;
  const now = useNow(250);
  const deadline = closesAt(s);
  const result = ctx.results[question.id];
  const revealed = s.phase === 'revealed' && result;
  const board = s.settings.leaderboard && result?.leaderboard;

  return (
    <section className={styles.questionStage} aria-labelledby="stage-question">
      <p className={styles.counter}>{tileLabel(s, t) ?? t('quiz.counter', { n: s.questionIndex + 1, total: s.questionIds.length })}</p>
      <h2 id="stage-question" className={styles.stageQuestion}>
        <InlineMarkdown text={question.title} />
      </h2>
      {question.body && !revealed && <Markdown source={question.body} />}
      {!revealed && s.settings.game?.mode !== 'bingo' && (question.type === 'single' || question.type === 'multi' || question.type === 'rank') && (
        <ol className={styles.stageOptions}>
          {(question.type === 'rank' ? question.items : question.options).map((o) => (
            <li key={o.id}>
              <InlineMarkdown text={o.text} />
            </li>
          ))}
        </ol>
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
          <LiveChart question={question} result={result} large />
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

function Final({ ctx }: { ctx: HostContext }) {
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
            {ctx.results[q.id] ? <LiveChart question={q} result={ctx.results[q.id]!} /> : <p className={styles.muted}>{t('live.noResults')}</p>}
          </li>
        ))}
      </ol>
    </section>
  );
}
