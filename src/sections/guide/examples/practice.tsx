import { Eye } from 'lucide-react';
import { useState, type ComponentType } from 'react';
import { useTranslation } from 'react-i18next';
import type { Badge } from '../../../content/badgeSchema';
import type { WarmupTaskItem } from '../../../content/warmups/model';
import { EMPTY_GAME, localDay } from '../../../data/gameModel';
import { EMPTY_SUMMARY } from '../../../data/progressSchemas';
import { Button } from '../../../ui/Button';
import { CodeEditor } from '../../../ui/CodeEditor';
import { Markdown } from '../../../ui/Markdown';
import { FlipCard } from '../../flashcards/FlipCard';
import { formatInterval } from '../../flashcards/PackView';
import { preview, RATINGS } from '../../flashcards/srs';
import { BadgeList, GameStats } from '../../home/game';
import { ResultTable } from '../../warmups/ResultTable';
import { SchemaDiagram } from '../../warmups/SchemaDiagram';
import { TaskHeading } from '../../warmups/TaskParts';
import { useDemo } from './demo';
import cards from '../../flashcards/Flashcards.module.css';
import warmups from '../../warmups/Warmups.module.css';

// Examples of practice: streaks, XP and badges, a flashcard, a warmup task.

const DAY = 86_400_000;

/** Some of the real badges (content/badges.yml). */
const BADGES: Badge[] = [
  { id: 'first-quiz', icon: 'trophy', name: { en: 'First quiz', de: 'Erstes Quiz' }, description: { en: 'Finish your first quiz.', de: 'Schließe dein erstes Quiz ab.' }, rule: { type: 'completed', contentType: 'quiz', count: 1 } },
  { id: 'streak-3', icon: 'flame', name: { en: '3-day streak', de: '3 Tage in Folge' }, description: { en: 'Practise on 3 days in a row.', de: 'Übe an 3 Tagen hintereinander.' }, rule: { type: 'streak', days: 3 } },
  { id: 'first-live-quiz', icon: 'radio', name: { en: 'Live and kicking', de: 'Live dabei' }, description: { en: 'Take part in a live quiz to the end.', de: 'Nimm bis zum Ende an einem Live-Quiz teil.' }, rule: { type: 'live', count: 1 } },
  { id: 'pack-learned', icon: 'layers', name: { en: 'Pack learned', de: 'Stapel gelernt' }, description: { en: 'Learn every card of a flashcard pack.', de: 'Lerne alle Karten eines Kartenstapels.' }, rule: { type: 'completed', contentType: 'cards', count: 1 } },
];

function useEarned() {
  const [now] = useState(() => Date.now());
  return { now, earned: { 'first-quiz': now - 9 * DAY, 'streak-3': now - 5 * DAY } };
}

function TodayStats() {
  const { now, earned } = useEarned();
  const days = [4, 3, 2, 1, 0].map((d) => localDay(now - d * DAY));
  const summary = { ...EMPTY_SUMMARY, game: { ...EMPTY_GAME, xp: 1240, days, best: 6, cap: { 'quiz:guide-demo': { d: localDay(now), xp: 35 } } } };
  return <GameStats summary={summary} badges={BADGES} earned={earned} now={now} />;
}

function Badges() {
  return <BadgeList badges={BADGES} earned={useEarned().earned} />;
}

function Flashcard({ flipped }: { flipped: boolean }) {
  const { t } = useTranslation();
  const demo = useDemo();
  const [now] = useState(() => Date.now());
  const intervals = preview(undefined, now);
  const question = demo.l({ en: 'Which clause filters groups after `GROUP BY`?', de: 'Welche Klausel filtert Gruppen nach `GROUP BY`?' });
  return (
    <>
      <FlipCard
        ariaLabel={t('cards.card')}
        label={demo.l({ en: 'Aggregation', de: 'Aggregation' })}
        flipped={flipped}
        front={
          <div className={cards.question}>
            <Markdown source={question} />
          </div>
        }
        back={
          <>
            <div className={cards.askedQuestion}>
              <Markdown source={question} />
            </div>
            <Markdown source={demo.l({ en: '`HAVING`, e.g. `HAVING COUNT(*) > 5`', de: '`HAVING`, z. B. `HAVING COUNT(*) > 5`' })} />
          </>
        }
      />
      {flipped ? (
        <div className={cards.ratings} role="group" aria-label={t('cards.howWell')}>
          {RATINGS.map((r) => (
            <button key={r} type="button" className={cards.rating} data-rating={r}>
              <strong>{t(`cards.rating.${r}`)}</strong>
              <span>{formatInterval(intervals[r] - now, t)}</span>
            </button>
          ))}
        </div>
      ) : (
        <div className={cards.actions}>
          <Button variant="primary" icon={<Eye size={18} />}>
            {t('cards.showAnswer')}
          </Button>
        </div>
      )}
    </>
  );
}

function WarmupTask() {
  const { t } = useTranslation();
  const demo = useDemo();
  const task: WarmupTaskItem = {
    id: 't-demo',
    title: demo.l({ en: 'Paintings per artist', de: 'Gemälde pro Künstler' }),
    prompt: demo.l({ en: 'List each artist with the number of their works, most first.', de: 'Liste jeden Künstler mit der Zahl seiner Werke auf, die meisten zuerst.' }),
    starter: '',
    check: 'result',
    columns: 'positions',
    hasSolution: true,
    bonus: false,
  };
  const code = 'SELECT a.full_name, COUNT(*) AS works\nFROM artists a\nJOIN works w ON w.artist_id = a.artist_id\nGROUP BY a.full_name\nORDER BY works DESC;';
  return (
    <div className={warmups.task}>
      <TaskHeading task={task} index={0} progress={{ solved: true, attempts: 2, viewed: false }} />
      <Markdown source={task.prompt} />
      <CodeEditor value={code} label={t('warmup.editorLabel', { n: 1 })} readOnly />
      <ResultTable
        columns={['full_name', 'works']}
        rows={[
          ['Pierre-Auguste Renoir', 469],
          ['Claude Monet', 382],
          ['Vincent van Gogh', 211],
        ]}
        rowCount={421}
        ms={4}
        label={t('warmup.resultLabel', { n: 1 })}
      />
    </div>
  );
}

/** The museum dataset's tables, as the SQL warmups' diagram shows them. */
function SchemaDiagramExample() {
  const table = (name: string, columns: [string, string][], primaryKey: string[], foreignKeys: { from: string[]; table: string; to: string[] }[] = []) => ({
    name,
    kind: 'table' as const,
    columns: columns.map(([c]) => c),
    types: columns.map(([, type]) => type),
    rows: 0,
    primaryKey,
    notNull: primaryKey,
    unique: [],
    foreignKeys,
  });
  const ref = (column: string, target: string) => ({ from: [column], table: target, to: [column] });
  return (
    <SchemaDiagram
      tables={[
        table('artists', [['artist_id', 'int'], ['full_name', 'varchar(60)'], ['nationality', 'varchar(20)'], ['style', 'varchar(20)']], ['artist_id']),
        table('museums', [['museum_id', 'int'], ['name', 'varchar(80)'], ['city', 'varchar(40)'], ['country', 'varchar(40)']], ['museum_id']),
        table('canvas_sizes', [['size_id', 'int'], ['width', 'int'], ['height', 'int'], ['label', 'varchar(60)']], ['size_id']),
        table('works', [['work_id', 'int'], ['name', 'varchar(120)'], ['artist_id', 'int'], ['style', 'varchar(20)'], ['museum_id', 'int']], ['work_id'], [ref('artist_id', 'artists'), ref('museum_id', 'museums')]),
        table('museum_hours', [['museum_id', 'int'], ['day', 'varchar(10)'], ['open', 'varchar(10)'], ['close', 'varchar(10)']], [], [ref('museum_id', 'museums')]),
        table('product_prices', [['work_id', 'int'], ['size_id', 'int'], ['sale_price', 'int'], ['regular_price', 'int']], [], [ref('work_id', 'works'), ref('size_id', 'canvas_sizes')]),
        table('subjects', [['work_id', 'int'], ['subject', 'varchar(60)']], [], [ref('work_id', 'works')]),
        table('image_links', [['work_id', 'int'], ['url', 'varchar(200)']], [], [ref('work_id', 'works')]),
      ]}
    />
  );
}

export const examples: Record<string, ComponentType> = {
  'schema-diagram': SchemaDiagramExample,
  'today-stats': TodayStats,
  badges: Badges,
  'flashcard-front': () => <Flashcard flipped={false} />,
  'flashcard-back': () => <Flashcard flipped />,
  'warmup-task': WarmupTask,
};
