import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { ContentDashboard, ItemInsightsProps, StudentItemProps } from '../../app/dashboard';
import { useContentItem } from '../../catalog/useCatalog';
import { cardsItemSchema } from '../../content/cards/model';
import { InlineMarkdown } from '../quizzes/player/inputs';
import { Skeleton } from '../../ui/Skeleton';
import { cardStateSchema, isLearned, type CardStates } from './srs';
import styles from './Flashcards.module.css';

// Flashcard packs on the instructor dashboard: a student's learned and due cards, and the
// batch's hardest cards (most lapses: "Again" on a card that was already learned).

const statesOf = (details: Record<string, unknown>): CardStates =>
  Object.fromEntries(
    Object.entries(details).flatMap(([id, value]) => {
      const parsed = cardStateSchema.safeParse(value);
      return parsed.success ? [[id, parsed.data]] : [];
    }),
  );

function StudentItem({ entry, progress }: StudentItemProps) {
  const { t } = useTranslation();
  const [now] = useState(() => Date.now());
  const states = Object.values(statesOf(progress.details));
  const reviewed = states.filter((s) => s.v);
  return (
    <span>
      {t('dashboard.cards.student', {
        learned: states.filter((s) => isLearned(s)).length,
        total: entry.count ?? states.length,
        reviewed: reviewed.length,
        due: reviewed.filter((s) => s.v!.due <= now).length,
      })}
    </span>
  );
}

function ItemInsights({ catalog, entry, students, progress }: ItemInsightsProps) {
  const { t } = useTranslation();
  const item = useContentItem(catalog, entry, cardsItemSchema);
  const cards = useMemo(() => {
    const totals = new Map<string, { lapses: number; reviewed: number; learned: number }>();
    for (const doc of Object.values(progress)) {
      for (const [id, state] of Object.entries(statesOf(doc.details))) {
        const total = totals.get(id) ?? { lapses: 0, reviewed: 0, learned: 0 };
        if (state.v) {
          total.lapses += state.v.l;
          total.reviewed++;
        }
        if (isLearned(state)) total.learned++;
        totals.set(id, total);
      }
    }
    return totals;
  }, [progress]);
  if (item.status === 'error') return <p role="alert">{t('dashboard.loadError')}</p>;
  if (item.status !== 'ready') return <Skeleton lines={6} />;

  const all = item.item.subtopics.flatMap((s) => s.cards);
  const hardest = all
    .map((card) => ({ card, ...(cards.get(card.id) ?? { lapses: 0, reviewed: 0, learned: 0 }) }))
    .filter((c) => c.lapses > 0)
    .sort((a, b) => b.lapses - a.lapses || a.learned - b.learned)
    .slice(0, 10);
  const opened = Object.keys(progress).length;
  return (
    <>
      <p>{t('dashboard.cards.summary', { opened, total: students.length, cards: all.length })}</p>
      <h2>{t('dashboard.cards.hardest')}</h2>
      {hardest.length === 0 ? (
        <p className={styles.muted}>{t('dashboard.cards.noLapses')}</p>
      ) : (
        <ol className={styles.hardest}>
          {hardest.map(({ card, lapses, reviewed, learned }) => (
            <li key={card.id}>
              <InlineMarkdown text={card.front} />
              <span className={styles.muted}> · {t('dashboard.cards.cardStats', { lapses, reviewed, learned })}</span>
            </li>
          ))}
        </ol>
      )}
    </>
  );
}

export const cardsDashboard: ContentDashboard = { StudentItem, ItemInsights };
