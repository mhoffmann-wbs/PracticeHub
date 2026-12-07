import { Radio } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { CARD_SIZES, maybeBingo, type CardSize } from '../../content/quiz/bingo';
import { monsterFor, MONSTERS, type Monster } from '../../content/quiz/boss';
import { GAME_MODES, type GameMode } from '../../content/quiz/games';
import { isScorable, type QuizItem } from '../../content/quiz/model';
import { RACE_LOOKS, type RaceLook } from '../../content/quiz/race';
import { useAllBatches } from '../../data/batches';
import type { LiveSettings } from '../../data/liveModel';
import { startLiveSession } from '../../data/liveSessions';
import { Button } from '../../ui/Button';
import { Dialog } from '../../ui/Dialog';
import { Checkbox, Field, FormError, FormStack, Input, Select } from '../../ui/Field';
import { useAction } from '../../ui/useAction';
import styles from './Live.module.css';

/** "Start live session" on a quiz's page (instructors), for quizzes that allow live mode. */
export function StartLiveButton({ item }: { item: QuizItem }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  if (!item.modes.includes('live')) return null;
  return (
    <>
      <Button size="s" icon={<Radio size={16} />} onClick={() => setOpen(true)}>
        {t('live.startButton')}
      </Button>
      {open && <StartLiveDialog item={item} onClose={() => setOpen(false)} />}
    </>
  );
}

function StartLiveDialog({ item, onClose }: { item: QuizItem; onClose: () => void }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const batches = useAllBatches();
  const { pending, error, run } = useAction();
  const [problem, setProblem] = useState<string>();
  const [batchIds, setBatchIds] = useState(new Set<string>());
  const [isPublic, setPublic] = useState(false);
  const [time, setTime] = useState(String(item.timePerQuestion));
  const [mode, setMode] = useState<GameMode>('classic');
  const [look, setLook] = useState<RaceLook>('track');
  const [monster, setMonster] = useState<Monster>(() => monsterFor(item.topics));
  const [size, setSize] = useState<CardSize>(5);
  // Bingo plays single-choice and number questions only.
  const bingoQuestions = item.questions.filter(maybeBingo);
  // The other games play only questions with a right answer (no info slides, polls, word clouds or scales).
  const gameQuestions = item.questions.filter((q) => isScorable(q));
  const played = mode === 'classic' ? item.questions : mode === 'bingo' ? bingoQuestions : gameQuestions;
  const [settings, setSettings] = useState<Omit<LiveSettings, 'timePerQuestion' | 'game'>>({ resultsMode: 'each', leaderboard: true, speedPoints: true, qna: false, reactions: true });
  // Bets don't fit the board (its own bets are on tiles and the final).
  const withBets = mode !== 'board' && settings.bets ? { bets: true } : {};
  const { bets: _bets, ...withoutBets } = settings;
  const set = (patch: Partial<typeof settings>) => setSettings((s) => ({ ...s, ...patch }));
  const active = batches.status === 'ready' ? batches.data.filter((b) => !b.archived) : [];

  const submit = () => {
    const timePerQuestion = Number(time);
    if (!batchIds.size && !isPublic) return setProblem(t('live.pickBatchOrPublic'));
    if (batchIds.size > 10) return setProblem(t('live.tooManyBatches'));
    if (!Number.isInteger(timePerQuestion) || timePerQuestion < 5 || timePerQuestion > 600) return setProblem(t('live.badTime'));
    if (mode === 'bingo' && !bingoQuestions.length) return setProblem(t('bingo.noQuestions'));
    if (!played.length) return setProblem(t('live.noGameQuestions'));
    void run(() =>
      startLiveSession({
        contentKey: item.key,
        title: item.title,
        batchIds: [...batchIds],
        public: isPublic,
        questionIds: played.map((q) => q.id),
        // The board shows each tile's result before the next pick.
        // The board and the race show each question's result before going on.
        settings: {
          ...withoutBets,
          ...withBets,
          ...(mode === 'board' || mode === 'race' ? { resultsMode: 'each' as const } : {}),
          timePerQuestion,
          // The boss fight ranks nobody against classmates.
          ...(mode === 'boss' ? { leaderboard: false } : {}),
          ...(mode === 'classic' ? {} : { game: mode === 'race' ? { mode, look } : mode === 'boss' ? { mode, monster } : mode === 'bingo' ? { mode, size } : { mode } }),
        },
      }),
    ).then((r) => r.ok && navigate(`/live/${r.value}/present`));
  };

  const formId = 'live-form';
  return (
    <Dialog
      open
      onClose={onClose}
      title={t('live.startTitle')}
      footer={
        <>
          <Button onClick={onClose}>{t('ui.cancel')}</Button>
          <Button type="submit" form={formId} variant="primary" disabled={pending}>
            {t('live.startSubmit')}
          </Button>
        </>
      }
    >
      <form
        id={formId}
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <FormStack>
          <p className={styles.muted}>{item.title}</p>
          <fieldset className={styles.fieldset}>
            <legend>{t('assign.batches')}</legend>
            {batches.status === 'ready' && active.length === 0 && <p className={styles.muted}>{t('assign.noBatches')}</p>}
            {active.map((b) => (
              <Checkbox
                key={b.id}
                label={b.name}
                checked={batchIds.has(b.id)}
                onChange={(e) => {
                  const next = new Set(batchIds);
                  if (e.target.checked) next.add(b.id);
                  else next.delete(b.id);
                  setProblem(undefined);
                  setBatchIds(next);
                }}
              />
            ))}
            <Checkbox
              label={
                <>
                  {t('live.public')} <span className={styles.muted}>{t('live.publicHint')}</span>
                </>
              }
              checked={isPublic}
              onChange={(e) => {
                setProblem(undefined);
                setPublic(e.target.checked);
              }}
            />
          </fieldset>
          <fieldset className={styles.fieldset}>
            <legend>{t('live.mode')}</legend>
            {GAME_MODES.map((m) => (
              <label key={m} className={styles.radio}>
                <input type="radio" name="mode" value={m} checked={mode === m} onChange={() => setMode(m)} />
                <span>
                  {t(`live.modes.${m}`)} <span className={styles.muted}>{t(`live.modeHints.${m}`)}</span>
                </span>
              </label>
            ))}
          </fieldset>
          {mode !== 'classic' && mode !== 'bingo' && played.length < item.questions.length && (
            <p className={styles.muted}>{t('live.gameQuestionsNote', { count: played.length, left: item.questions.length - played.length })}</p>
          )}
          {mode === 'race' && (
            <fieldset className={styles.fieldset}>
              <legend>{t('race.look')}</legend>
              {RACE_LOOKS.map((l) => (
                <label key={l} className={styles.radio}>
                  <input type="radio" name="look" value={l} checked={look === l} onChange={() => setLook(l)} />
                  <span>{t(`race.looks.${l}`)}</span>
                </label>
              ))}
            </fieldset>
          )}
          {mode === 'bingo' && (
            <fieldset className={styles.fieldset}>
              <legend>{t('bingo.size')}</legend>
              {CARD_SIZES.map((n) => (
                <label key={n} className={styles.radio}>
                  <input type="radio" name="size" value={n} checked={size === n} onChange={() => setSize(n)} />
                  <span>{t(`bingo.sizes.${n}`)}</span>
                </label>
              ))}
              <p className={styles.muted}>{t('bingo.questionsNote', { count: bingoQuestions.length, left: item.questions.length - bingoQuestions.length })}</p>
            </fieldset>
          )}
          {mode === 'boss' && (
            <Field label={t('boss.monster')}>
              {(p) => (
                <Select {...p} value={monster} onChange={(e) => setMonster(e.target.value as Monster)}>
                  {MONSTERS.map((m) => (
                    <option key={m} value={m}>
                      {t(`boss.monsters.${m}`)}
                    </option>
                  ))}
                </Select>
              )}
            </Field>
          )}
          <fieldset className={styles.fieldset} hidden={mode === 'board' || mode === 'race'}>
            <legend>{t('live.resultsMode')}</legend>
            {(['each', 'end'] as const).map((mode) => (
              <label key={mode} className={styles.radio}>
                <input type="radio" name="resultsMode" value={mode} checked={settings.resultsMode === mode} onChange={() => set({ resultsMode: mode })} />
                <span>{t(`live.resultsModes.${mode}`)}</span>
              </label>
            ))}
          </fieldset>
          <Field label={t('live.timePerQuestion')} hint={t('live.timePerQuestionHint')}>
            {(p) => <Input {...p} type="number" min={5} max={600} step={1} inputMode="numeric" value={time} onChange={(e) => setTime(e.target.value)} />}
          </Field>
          {mode !== 'boss' && <Checkbox label={t('live.settings.leaderboard')} checked={settings.leaderboard} onChange={(e) => set({ leaderboard: e.target.checked })} />}
          <Checkbox label={t('live.settings.speedPoints')} checked={settings.speedPoints} onChange={(e) => set({ speedPoints: e.target.checked })} />
          {mode !== 'board' && (
            <Checkbox label={t('live.settings.bets')} checked={!!settings.bets} onChange={(e) => set({ bets: e.target.checked || undefined })} />
          )}
          <Checkbox label={t('live.settings.reactions')} checked={settings.reactions} onChange={(e) => set({ reactions: e.target.checked })} />
          <Checkbox label={t('live.settings.qna')} checked={settings.qna} onChange={(e) => set({ qna: e.target.checked })} />
          <FormError>{problem ?? error}</FormError>
        </FormStack>
      </form>
    </Dialog>
  );
}
