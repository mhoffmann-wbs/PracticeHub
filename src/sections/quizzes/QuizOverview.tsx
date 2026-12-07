import { CircleCheck, EyeOff } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { ItemQuestion, KeyEntry, QuizItem, QuizKey } from '../../content/quiz/model';
import { Button } from '../../ui/Button';
import { Markdown } from '../../ui/Markdown';
import { Skeleton } from '../../ui/Skeleton';
import { Tag } from '../../ui/Tag';
import { InlineMarkdown } from './player/inputs';
import styles from './Quizzes.module.css';

/**
 * Every question with its answers, for instructors before they start a live quiz or share it.
 * The answer key is loaded only when the list is opened.
 */
export function QuizOverview({ item, loadKey }: { item: QuizItem; loadKey: () => Promise<QuizKey> }) {
  const { t } = useTranslation();
  const [key, setKey] = useState<QuizKey | 'loading' | 'error'>();
  const all = withHidden(item);
  const hidden = item.hiddenQuestions?.length ?? 0;

  const load = () => {
    setKey('loading');
    loadKey().then(setKey, () => setKey('error'));
  };

  return (
    <details
      className={styles.overview}
      onToggle={(e) => {
        if (e.currentTarget.open && key === undefined) load();
      }}
    >
      <summary>
        {t('quiz.overview', { count: item.questions.length })}
        {hidden > 0 && ` · ${t('quiz.overviewHidden', { count: hidden })}`}
      </summary>
      {key === 'loading' && <Skeleton lines={4} />}
      {key === 'error' && (
        <p role="alert">
          {t('quiz.keyError')} <Button size="s" onClick={load}>{t('catalog.retry')}</Button>
        </p>
      )}
      {typeof key === 'object' && (
        <ol className={styles.overviewList}>
          {all.map(({ question: q, hidden }) => (
            <li key={q.id} data-hidden={hidden || undefined}>
              <OverviewQuestion question={q} entry={key.questions[q.id]} hidden={hidden} />
            </li>
          ))}
        </ol>
      )}
    </details>
  );
}

/** Every question in the file's order: what students get, and the hidden ones in their places. */
export function withHidden(item: QuizItem): { question: ItemQuestion; hidden: boolean }[] {
  const shown = item.questions.map((question) => ({ question, hidden: false }));
  for (const { position, ...question } of [...(item.hiddenQuestions ?? [])].sort((a, b) => a.position - b.position)) {
    shown.splice(position, 0, { question: question as ItemQuestion, hidden: true });
  }
  return shown;
}

function OverviewQuestion({ question: q, entry, hidden }: { question: ItemQuestion; entry: KeyEntry | undefined; hidden: boolean }) {
  const { t } = useTranslation();
  const correct = new Set(entry?.correct ?? []);
  return (
    <>
      <p className={styles.overviewTitle}>
        <strong>
          <InlineMarkdown text={q.title} />
        </strong>{' '}
        <span className={styles.muted}>
          {t(`editor.types.${q.type}`)}
          {q.type !== 'info' && q.points > 0 && ` · ${t('quiz.points', { count: q.points })}`}
        </span>
        {hidden && (
          <Tag>
            <EyeOff size={14} aria-hidden="true" /> {t('editor.hiddenQuestion')}
          </Tag>
        )}
      </p>
      {q.body && <Markdown source={q.body} />}
      {(q.type === 'single' || q.type === 'multi') && (
        <>
          <ul className={styles.overviewOptions}>
            {q.options.map((o) => (
              <li key={o.id} data-correct={correct.has(o.id) || undefined}>
                {correct.has(o.id) && <CircleCheck size={16} aria-label={t('quiz.correctOption')} />}
                <InlineMarkdown text={o.text} />
              </li>
            ))}
          </ul>
          {q.poll && <p className={styles.muted}>{t('quiz.noRightAnswer')}</p>}
        </>
      )}
      {q.type === 'rank' &&
        (q.ordered && entry?.order ? (
          <p>{t('quiz.correctOrder', { order: entry.order.map((id) => q.items.find((i) => i.id === id)?.text ?? id).join(' → ') })}</p>
        ) : (
          <p>{q.items.map((i) => i.text).join(' · ')}</p>
        ))}
      {q.type === 'text' && entry?.accept && <p>{t('quiz.accepted', { answers: entry.accept.join(' · ') })}</p>}
      {q.type === 'number' && entry?.answer !== undefined && (
        <p>{t('quiz.correctNumber', { answer: entry.tolerance ? `${entry.answer} ± ${entry.tolerance}` : entry.answer })}</p>
      )}
      {q.type === 'scale' && (
        <p className={styles.muted}>
          {q.low ? `${q.min} (${q.low})` : q.min} – {q.high ? `${q.max} (${q.high})` : q.max}
        </p>
      )}
      {q.type === 'wordcloud' && <p className={styles.muted}>{t('quiz.hint.wordcloud', { count: q.max })}</p>}
      {entry?.explanation && (
        <div className={styles.overviewExplanation}>
          <Markdown source={entry.explanation} />
        </div>
      )}
    </>
  );
}
