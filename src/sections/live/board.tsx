import { Check, Coins, Dices, Hand, SkipForward, Sparkles, Undo2, Wand2, X } from 'lucide-react';
import { useState, type CSSProperties, type DragEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { useCatalog, useVocabulary } from '../../catalog/useCatalog';
import {
  autoLayout,
  boardQuestions,
  maxBet,
  MAX_COLUMNS,
  MAX_ROWS,
  MAX_WAGER_TILES,
  MIN_COLUMNS,
  MIN_ROWS,
  MIN_WAGER,
  setupBoard,
  type BoardLayout,
  type BoardState,
} from '../../content/quiz/board';
import type { ItemQuestion, QuizItem } from '../../content/quiz/model';
import type { Team } from '../../content/quiz/teams';
import type { LiveSession } from '../../data/liveModel';
import { loadQuestionRates, sendMove, setGame } from '../../data/liveSessions';
import { Button } from '../../ui/Button';
import { useConfirm } from '../../ui/Confirm';
import { Input, Select } from '../../ui/Field';
import { useAction } from '../../ui/useAction';
import { InlineMarkdown } from '../quizzes/player/inputs';
import type { BoardCommands } from './HostFrame';
import { withBoard } from './boardHost';
import { teamColor, TeamTag } from './teams';
import styles from './Live.module.css';

// The quiz board's views (docs/plan/28-quiz-board.md): the board itself, the host's setup, and
// what students, the projector and the host's controls show at each stage.

const teamOf = (s: LiveSession, id: string | null | undefined) => s.teams.find((t) => t.id === id);
const teamStyle = (team: Team | undefined) => (team ? ({ '--team': teamColor(team) } as CSSProperties) : undefined);

/** The board: topic columns, point rows; taken tiles in the colour of the team that played them. */
export function BoardGrid({ session: s, board, onPick, large = false }: { session: LiveSession; board: BoardLayout & Partial<BoardState>; onPick?: (q: string) => void; large?: boolean }) {
  const { t, i18n } = useTranslation();
  return (
    <table className={styles.board} data-large={large || undefined}>
      <thead>
        <tr>
          {board.columns.map((c, i) => (
            <th key={i} scope="col">
              {c.name}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {board.values.map((value, row) => (
          <tr key={row}>
            {board.columns.map((c, col) => {
              const q = c.tiles[row] ?? null;
              const taken = q ? board.taken?.[q] : undefined;
              const current = q !== null && board.tile?.q === q;
              const points = value.toLocaleString(i18n.language);
              if (!q) return <td key={col} className={styles.tileEmpty} />;
              if (taken) {
                const team = teamOf(s, taken.team);
                return (
                  <td key={col} className={styles.tileTaken} style={teamStyle(team)} data-current={current || undefined}>
                    <span className="visually-hidden">{t('board.tileTaken', { column: c.name, points, team: team?.name })}</span>
                    <span aria-hidden="true">
                      {taken.correct ? <Check size={16} /> : <X size={16} />} {taken.points > 0 ? `+${taken.points}` : taken.points}
                    </span>
                    {taken.steal && (
                      <span className={styles.tileSteal} style={teamStyle(teamOf(s, taken.steal.team))}>
                        {t('board.stole', { team: teamOf(s, taken.steal.team)?.name, points: taken.steal.points > 0 ? `+${taken.steal.points}` : taken.steal.points })}
                      </span>
                    )}
                  </td>
                );
              }
              return (
                <td key={col} data-current={current || undefined}>
                  {onPick ? (
                    <button type="button" className={styles.tile} aria-label={t('board.pickTile', { column: c.name, points })} onClick={() => onPick(q)}>
                      {points}
                    </button>
                  ) : (
                    <span className={styles.tile}>{points}</span>
                  )}
                </td>
              );
            })}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

// ---- Setup (the host, in the lobby) ----

type Slot = { kind: 'tile'; col: number; row: number } | { kind: 'unused'; q: string };

/** The host sets up the board while students join: size, automatic filling, drag and drop (or tap two places to swap), wager tiles, the final question. */
export function BoardSetup({ session: s, item }: { session: LiveSession; item: QuizItem }) {
  const { t } = useTranslation();
  const catalog = useCatalog();
  const vocab = useVocabulary(catalog.status === 'ready' ? catalog.catalog : EMPTY_CATALOG);
  const { pending, error, run } = useAction();
  const saved = s.game.board;
  const [size, setSize] = useState({ columns: saved?.columns.length ?? 3, rows: saved?.values.length ?? 3 });
  const [selected, setSelected] = useState<Slot>();
  const questions = item.questions.filter((q) => s.questionIds.includes(q.id));
  const eligible = boardQuestions(questions);
  const byId = new Map(questions.map((q) => [q.id, q]));

  const save = (layout: BoardLayout) => void run(() => setGame(s, withBoard(s.game, setupBoard(layout))));
  const fill = () =>
    void run(async () => {
      const rates = await loadQuestionRates(s.contentKey).catch(() => ({}));
      await setGame(s, withBoard(s.game, setupBoard(autoLayout(eligible, item.topics, rates, size.columns, size.rows, vocab.topicName))));
    });

  if (!saved) {
    return (
      <section aria-labelledby="board-setup" className={styles.boardSetup}>
        <h2 id="board-setup">{t('board.setup')}</h2>
        <p className={styles.muted}>{t('board.setupHint', { count: eligible.length })}</p>
        <SizeFields size={size} setSize={setSize} />
        <Button variant="primary" icon={<Wand2 size={16} />} disabled={pending || !eligible.length} onClick={fill}>
          {t('board.fill')}
        </Button>
        {error && <p role="alert">{error}</p>}
      </section>
    );
  }

  const layout: BoardLayout = { columns: saved.columns, values: saved.values, wager: saved.wager, final: saved.final };
  const placed = new Set(layout.columns.flatMap((c) => c.tiles).filter((q): q is string => q !== null));
  const unused = eligible.filter((q) => !placed.has(q.id) && q.id !== layout.final);
  const at = (slot: Slot) => (slot.kind === 'tile' ? (layout.columns[slot.col]?.tiles[slot.row] ?? null) : slot.q);
  const put = (columns: BoardLayout['columns'], slot: Slot, q: string | null) => {
    if (slot.kind === 'tile') columns[slot.col]!.tiles[slot.row] = q;
  };
  /** Swaps what two places hold (a tile and an unused question: the question goes on the tile). */
  const swap = (a: Slot, b: Slot) => {
    const columns = layout.columns.map((c) => ({ ...c, tiles: [...c.tiles] }));
    const qa = at(a);
    const qb = at(b);
    put(columns, a, qb);
    put(columns, b, qa);
    const onBoard = new Set(columns.flatMap((c) => c.tiles));
    save({ ...layout, columns, wager: layout.wager.filter((q) => onBoard.has(q)) });
  };
  const choose = (slot: Slot) => {
    if (!selected) return setSelected(slot);
    if (!(selected.kind === 'unused' && slot.kind === 'unused')) swap(selected, slot);
    setSelected(undefined);
  };
  const isSelected = (slot: Slot) => JSON.stringify(slot) === JSON.stringify(selected);
  const drag = (slot: Slot) => ({
    draggable: true,
    onDragStart: (e: DragEvent) => e.dataTransfer.setData('application/x-board-slot', JSON.stringify(slot)),
  });
  const drop = (slot: Slot) => ({
    onDragOver: (e: DragEvent) => e.preventDefault(),
    onDrop: (e: DragEvent) => {
      e.preventDefault();
      const from = e.dataTransfer.getData('application/x-board-slot');
      if (from) swap(JSON.parse(from) as Slot, slot);
    },
  });
  const toggleWager = (q: string) =>
    save({ ...layout, wager: layout.wager.includes(q) ? layout.wager.filter((x) => x !== q) : layout.wager.length < MAX_WAGER_TILES ? [...layout.wager, q] : layout.wager });
  const title = (q: string | null) => (q ? (byId.get(q)?.title ?? q) : '');

  return (
    <section aria-labelledby="board-setup" className={styles.boardSetup}>
      <h2 id="board-setup">{t('board.setup')}</h2>
      <p className={styles.muted}>{t('board.editHint', { count: MAX_WAGER_TILES })}</p>
      <div className={styles.hostButtons}>
        <SizeFields size={size} setSize={setSize} />
        <Button icon={<Wand2 size={16} />} disabled={pending} onClick={fill}>
          {t('board.refill')}
        </Button>
      </div>
      <div className={styles.setupGrid} style={{ '--columns': layout.columns.length } as CSSProperties}>
        {layout.columns.map((c, col) => (
          <div key={col} className={styles.setupColumn}>
            <Input
              aria-label={t('board.columnName', { n: col + 1 })}
              defaultValue={c.name}
              maxLength={40}
              onBlur={(e) => {
                const name = e.target.value.trim();
                if (name && name !== c.name) save({ ...layout, columns: layout.columns.map((x, i) => (i === col ? { ...x, name } : x)) });
              }}
            />
            {c.tiles.map((q, row) => {
              const slot: Slot = { kind: 'tile', col, row };
              return (
                <div key={row} className={styles.setupTile} data-selected={isSelected(slot) || undefined} {...drop(slot)}>
                  <button type="button" className={styles.setupTileButton} {...drag(slot)} aria-pressed={isSelected(slot)} onClick={() => choose(slot)}>
                    <strong>{layout.values[row]}</strong> <span>{q ? <InlineMarkdown text={title(q)} /> : t('board.emptyTile')}</span>
                  </button>
                  {q && (
                    <label className={styles.wagerToggle}>
                      <input type="checkbox" checked={layout.wager.includes(q)} disabled={!layout.wager.includes(q) && layout.wager.length >= MAX_WAGER_TILES} onChange={() => toggleWager(q)} />
                      {t('board.wagerTile')}
                    </label>
                  )}
                </div>
              );
            })}
          </div>
        ))}
      </div>
      <h3>{t('board.unused', { count: unused.length })}</h3>
      <ul className={styles.unused} {...drop({ kind: 'unused', q: '' })}>
        {unused.map((q) => {
          const slot: Slot = { kind: 'unused', q: q.id };
          return (
            <li key={q.id}>
              <button type="button" className={styles.setupTileButton} {...drag(slot)} aria-pressed={isSelected(slot)} onClick={() => choose(slot)}>
                <InlineMarkdown text={q.title} />
              </button>
            </li>
          );
        })}
      </ul>
      <label className={styles.inlineField}>
        {t('board.finalQuestion')}{' '}
        <Select value={layout.final ?? ''} onChange={(e) => save({ ...layout, final: e.target.value || null })}>
          <option value="">{t('board.noFinal')}</option>
          {[...(layout.final ? [byId.get(layout.final)!] : []), ...unused].filter(Boolean).map((q: ItemQuestion) => (
            <option key={q.id} value={q.id}>
              {q.title}
            </option>
          ))}
        </Select>
      </label>
      {error && <p role="alert">{error}</p>}
    </section>
  );
}

function SizeFields({ size, setSize }: { size: { columns: number; rows: number }; setSize: (size: { columns: number; rows: number }) => void }) {
  const { t } = useTranslation();
  const range = (min: number, max: number) => Array.from({ length: max - min + 1 }, (_, i) => min + i);
  return (
    <span className={styles.hostButtons}>
      <label className={styles.inlineField}>
        {t('board.columns')}{' '}
        <Select value={String(size.columns)} onChange={(e) => setSize({ ...size, columns: Number(e.target.value) })}>
          {range(MIN_COLUMNS, MAX_COLUMNS).map((n) => (
            <option key={n}>{n}</option>
          ))}
        </Select>
      </label>
      <label className={styles.inlineField}>
        {t('board.rows')}{' '}
        <Select value={String(size.rows)} onChange={(e) => setSize({ ...size, rows: Number(e.target.value) })}>
          {range(MIN_ROWS, MAX_ROWS).map((n) => (
            <option key={n}>{n}</option>
          ))}
        </Select>
      </label>
    </span>
  );
}

const EMPTY_CATALOG = { version: '', defaultLanguage: 'en' as const, courses: [], topics: [], sets: [], datasets: [], badges: [], deleted: [], entries: [] };

// ---- During the game ----

/** Board stages that show the board (or a bet, or a steal) instead of a question. */
export const showsBoard = (s: LiveSession) => {
  const stage = s.game.board?.stage;
  return stage === 'pick' || stage === 'wager' || stage === 'steal' || stage === 'finalWager' || (stage === 'done' && s.phase !== 'final' && s.phase !== 'ended');
};

/** What a student sees and does on the board: pick for their team, bet, steal. */
export function StudentBoard({ session: s, team }: { session: LiveSession; team?: Team }) {
  const { t } = useTranslation();
  const b = s.game.board!;
  const { pending, error, run } = useAction();
  const turn = teamOf(s, b.turn);
  const mine = !!team && b.turn === team.id;
  const move = (m: Parameters<typeof sendMove>[1]) => void run(() => sendMove(s.id, m));

  return (
    <div className={styles.boardStudent}>
      {b.stage === 'pick' && <p className={styles.bigText}>{mine ? t('board.yourPick') : t('board.teamPicks', { team: turn?.name })}</p>}
      {b.stage === 'wager' && b.tile && (
        <WagerBox session={s} board={b} team={team} betting={team?.id === b.tile.team} final={false} onBet={(amount) => move({ kind: 'bet', round: b.round, amount })} pending={pending} />
      )}
      {b.stage === 'finalWager' && <WagerBox session={s} board={b} team={team} betting={!!team} final onBet={(amount) => move({ kind: 'bet', round: b.round, amount })} pending={pending} />}
      {b.stage === 'steal' && b.tile && (
        <div className={styles.stealBox}>
          {team?.id === b.stealTeam ? (
            b.stealClaimed ? (
              <p className={styles.bigText}>{t('board.stealing')}</p>
            ) : (
              <Button variant="primary" icon={<Hand size={18} />} disabled={pending} onClick={() => move({ kind: 'steal', round: b.round })}>
                {t('board.steal', { points: Math.round(b.tile.value / 2) })}
              </Button>
            )
          ) : (
            <p className={styles.bigText}>{t('board.maySteal', { team: teamOf(s, b.stealTeam)?.name })}</p>
          )}
          <p className={styles.muted}>{t('board.stealHint')}</p>
        </div>
      )}
      {b.stage === 'done' && <p className={styles.bigText}>{t('board.boardDone')}</p>}
      {error && <p role="alert">{error}</p>}
      <BoardGrid session={s} board={b} onPick={b.stage === 'pick' && mine && !pending ? (q) => move({ kind: 'pick', round: b.round, tile: q }) : undefined} />
    </div>
  );
}

function WagerBox({ session: s, board: b, team, betting, final, onBet, pending }: { session: LiveSession; board: BoardState; team?: Team; betting: boolean; final: boolean; onBet: (amount: number) => void; pending: boolean }) {
  const { t, i18n } = useTranslation();
  const min = final ? 0 : MIN_WAGER;
  const max = team ? maxBet(b, s.game.scores[team.id] ?? 0, final) : 0;
  const [amount, setAmount] = useState(String(min));
  const current = team ? b.bets[team.id] : undefined;
  return (
    <div className={styles.stealBox}>
      <p className={styles.bigText}>
        <Coins size={24} aria-hidden="true" /> {final ? t('board.finalWager') : t('board.wagerFound', { team: teamOf(s, b.tile?.team)?.name })}
      </p>
      {betting ? (
        <form
          className={styles.hostButtons}
          onSubmit={(e) => {
            e.preventDefault();
            onBet(Math.min(max, Math.max(min, Math.round(Number(amount) || 0))));
          }}
        >
          <label className={styles.inlineField}>
            {t('board.yourBet', { min: min.toLocaleString(i18n.language), max: max.toLocaleString(i18n.language) })}{' '}
            <Input type="number" min={min} max={max} step={50} inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value)} />
          </label>
          <Button type="submit" variant="primary" icon={<Dices size={16} />} disabled={pending}>
            {t('board.bet')}
          </Button>
        </form>
      ) : (
        <p className={styles.muted}>{t('board.othersBet')}</p>
      )}
      {current !== undefined && <p role="status">{t('board.teamBet', { amount: current.toLocaleString(i18n.language) })}</p>}
    </div>
  );
}

/** The result of the tile just played, for students and the projector. */
export function TileResult({ session: s }: { session: LiveSession }) {
  const { t } = useTranslation();
  const b = s.game.board;
  const taken = b?.tile ? b.taken[b.tile.q] : undefined;
  if (!b?.tile || !taken || (b.stage !== 'result' && b.stage !== 'steal')) return null;
  const team = teamOf(s, taken.team);
  return (
    <p className={styles.tileResult} style={teamStyle(team)} role="status" data-correct={taken.correct || undefined}>
      <Sparkles size={20} aria-hidden="true" /> {t(taken.correct ? 'board.won' : 'board.lost', { team: team?.name, points: Math.abs(taken.points) })}
    </p>
  );
}

/** The projector during board stages. */
export function PresenterBoard({ session: s }: { session: LiveSession }) {
  const { t, i18n } = useTranslation();
  const b = s.game.board!;
  const turn = teamOf(s, b.turn);
  return (
    <section className={styles.boardStage} aria-label={t('board.title')}>
      {b.stage === 'pick' && turn && (
        <p className={styles.bigText}>
          <TeamTag team={turn} /> {t('board.picks')}
        </p>
      )}
      {b.stage === 'wager' && b.tile && (
        <p className={styles.bigText}>
          <Coins size={28} aria-hidden="true" /> {t('board.wagerFound', { team: teamOf(s, b.tile.team)?.name })}
          {b.bets[b.tile.team] !== undefined && ` · ${t('board.teamBet', { amount: b.bets[b.tile.team]!.toLocaleString(i18n.language) })}`}
        </p>
      )}
      {b.stage === 'finalWager' && (
        <div>
          <p className={styles.bigText}>
            <Coins size={28} aria-hidden="true" /> {t('board.finalWager')}
          </p>
          <ul className={styles.names}>
            {s.teams.map((team) => (
              <li key={team.id}>
                <TeamTag team={team} /> {b.bets[team.id] !== undefined ? t('board.hasBet') : t('board.betting')}
              </li>
            ))}
          </ul>
        </div>
      )}
      {b.stage === 'steal' && (
        <p className={styles.bigText}>{b.stealClaimed ? t('board.teamSteals', { team: teamOf(s, b.stealTeam)?.name }) : t('board.mayStealCountdown', { team: teamOf(s, b.stealTeam)?.name })}</p>
      )}
      {b.stage === 'done' && <p className={styles.bigText}>{t('board.boardDone')}</p>}
      <BoardGrid session={s} board={b} large />
    </section>
  );
}

/** The host's board controls during the game: pick for the team, skip, undo, end early. */
export function BoardHostPanel({ session: s, commands, pending }: { session: LiveSession; commands: BoardCommands; pending: boolean }) {
  const { t } = useTranslation();
  const confirm = useConfirm();
  const b = s.game.board;
  if (!b || b.stage === 'setup') return null;
  const turn = teamOf(s, b.turn);
  return (
    <section aria-labelledby="board-host" className={styles.boardSetup}>
      <h2 id="board-host">{t('board.title')}</h2>
      {b.stage === 'pick' && turn && <p>{t('board.pickFor', { team: turn.name })}</p>}
      <div className={styles.hostButtons}>
        {b.stage === 'pick' && (
          <>
            <Button icon={<SkipForward size={16} />} disabled={pending} onClick={commands.skipTurn}>
              {t('board.skipTurn')}
            </Button>
            <Button variant="ghost" disabled={pending} onClick={async () => (await confirm(t('board.confirmEnd'), { confirmLabel: t('board.endBoard') })) && commands.endBoard()}>
              {t('board.endBoard')}
            </Button>
          </>
        )}
        {b.undo && (
          <Button variant="ghost" icon={<Undo2 size={16} />} disabled={pending} onClick={commands.undo}>
            {t('board.undo')}
          </Button>
        )}
      </div>
      <BoardGrid session={s} board={b} onPick={b.stage === 'pick' && !pending ? commands.pickFor : undefined} />
    </section>
  );
}
