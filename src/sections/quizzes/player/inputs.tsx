import { ArrowDown, ArrowUp, Check, X } from 'lucide-react';
import { useContext } from 'react';
import { useTranslation } from 'react-i18next';
import type { Answer, ItemQuestion, KeyEntry } from '../../../content/quiz/model';
import { normalizeText } from '../../../content/quiz/scoring';
import { MarkdownImages } from '../../../ui/Markdown';
import { renderMarkdown } from '../../../ui/renderMarkdown';
import styles from './Player.module.css';

// One input per question type. `feedback` (the key entry) is set once the question is checked:
// the input is then read-only and shows what was right.

export interface InputProps<Q extends ItemQuestion = ItemQuestion> {
  question: Q;
  answer: Answer | undefined;
  onChange: (answer: Answer) => void;
  /** Shuffled ids for options or rank items. */
  order?: string[];
  feedback?: KeyEntry;
  locked: boolean;
}

/** Inline Markdown (code, bold, links) in option texts, without a wrapping paragraph. */
export function InlineMarkdown({ text }: { text: string }) {
  const images = useContext(MarkdownImages);
  const html = renderMarkdown(text, images).trim().replace(/^<p>([\s\S]*)<\/p>$/, '$1');
  return <span className={styles.inlineMd} dangerouslySetInnerHTML={{ __html: html }} />;
}

function ordered<T extends { id: string }>(items: T[], order?: string[]): T[] {
  if (!order) return items;
  const byId = new Map(items.map((i) => [i.id, i]));
  return order.flatMap((id) => byId.get(id) ?? []);
}

export function ChoiceInput({ question, answer, onChange, order, feedback, locked }: InputProps<Extract<ItemQuestion, { type: 'single' | 'multi' }>>) {
  const { t } = useTranslation();
  const multi = question.type === 'multi';
  const chosen = new Set(multi ? (Array.isArray(answer) ? answer : []) : typeof answer === 'string' ? [answer] : []);
  const correct = new Set(feedback?.correct ?? []);
  const toggle = (id: string) => {
    if (locked) return;
    if (!multi) return onChange(id);
    const next = new Set(chosen);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    onChange(question.options.filter((o) => next.has(o.id)).map((o) => o.id));
  };
  return (
    <div role={multi ? 'group' : 'radiogroup'} aria-label={question.title} className={styles.options}>
      {ordered(question.options, order).map((option, i) => {
        const isChosen = chosen.has(option.id);
        const state = feedback && !question.poll ? (correct.has(option.id) ? 'correct' : isChosen ? 'wrong' : undefined) : undefined;
        return (
          <button
            key={option.id}
            type="button"
            role={multi ? 'checkbox' : 'radio'}
            aria-checked={isChosen}
            aria-disabled={locked || undefined}
            className={styles.option}
            data-chosen={isChosen || undefined}
            data-state={state}
            onClick={() => toggle(option.id)}
          >
            <span className={styles.optionKey} aria-hidden="true">
              {i + 1}
            </span>
            <span className={styles.optionText}>
              <InlineMarkdown text={option.text} />
            </span>
            {state === 'correct' && <Check size={20} aria-label={t('quiz.correctOption')} />}
            {state === 'wrong' && <X size={20} aria-label={t('quiz.wrongOption')} />}
          </button>
        );
      })}
    </div>
  );
}

export function WordcloudInput({ question, answer, onChange, locked }: InputProps<Extract<ItemQuestion, { type: 'wordcloud' }>>) {
  const { t } = useTranslation();
  const words = Array.isArray(answer) ? answer : [];
  const values = Array.from({ length: question.max }, (_, i) => words[i] ?? '');
  return (
    <div className={styles.words}>
      {values.map((value, i) => (
        <input
          key={i}
          className={styles.textInput}
          value={value}
          maxLength={40}
          disabled={locked}
          aria-label={t('quiz.wordN', { n: i + 1 })}
          onChange={(e) => {
            const next = [...values];
            next[i] = e.target.value;
            onChange(next.map((w) => w.trim()).filter(Boolean).length ? next : []);
          }}
        />
      ))}
    </div>
  );
}

export function ScaleInput({ question, answer, onChange, locked }: InputProps<Extract<ItemQuestion, { type: 'scale' }>>) {
  const values = Array.from({ length: question.max - question.min + 1 }, (_, i) => question.min + i);
  return (
    <div className={styles.scale}>
      <div role="radiogroup" aria-label={question.title} className={styles.scaleValues}>
        {values.map((v) => (
          <button
            key={v}
            type="button"
            role="radio"
            aria-checked={answer === v}
            aria-disabled={locked || undefined}
            className={styles.scaleValue}
            data-chosen={answer === v || undefined}
            onClick={() => !locked && onChange(v)}
          >
            {v}
          </button>
        ))}
      </div>
      {(question.low || question.high) && (
        <div className={styles.scaleLabels}>
          <span>{question.low}</span>
          <span>{question.high}</span>
        </div>
      )}
    </div>
  );
}

export function RankInput({ question, answer, onChange, order, feedback, locked }: InputProps<Extract<ItemQuestion, { type: 'rank' }>>) {
  const { t } = useTranslation();
  const current = Array.isArray(answer) && answer.length === question.items.length ? answer : (order ?? question.items.map((i) => i.id));
  const byId = new Map(question.items.map((i) => [i.id, i]));
  const move = (from: number, to: number) => {
    if (locked || to < 0 || to >= current.length) return;
    const next = [...current];
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item!);
    onChange(next);
  };
  return (
    <ol className={styles.rank} aria-label={question.title}>
      {current.map((id, i) => {
        const state = feedback?.order ? (feedback.order[i] === id ? 'correct' : 'wrong') : undefined;
        return (
          <li
            key={id}
            className={styles.rankItem}
            data-state={state}
            draggable={!locked}
            onDragStart={(e) => e.dataTransfer.setData('text/plain', String(i))}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              move(Number(e.dataTransfer.getData('text/plain')), i);
            }}
          >
            <span className={styles.optionKey}>{i + 1}</span>
            <span className={styles.optionText}>
              <InlineMarkdown text={byId.get(id)?.text ?? ''} />
            </span>
            {!locked && (
              <span className={styles.rankButtons}>
                <button type="button" aria-label={t('quiz.moveUp', { item: byId.get(id)?.text })} disabled={i === 0} onClick={() => move(i, i - 1)}>
                  <ArrowUp size={18} />
                </button>
                <button type="button" aria-label={t('quiz.moveDown', { item: byId.get(id)?.text })} disabled={i === current.length - 1} onClick={() => move(i, i + 1)}>
                  <ArrowDown size={18} />
                </button>
              </span>
            )}
          </li>
        );
      })}
    </ol>
  );
}

export function TextInput({ question, answer, onChange, feedback, locked }: InputProps<Extract<ItemQuestion, { type: 'text' }>>) {
  const { t } = useTranslation();
  const value = typeof answer === 'string' ? answer : '';
  const right = feedback?.accept?.some((a) => normalizeText(a) === normalizeText(value));
  return (
    <input
      className={styles.textInput}
      value={value}
      disabled={locked}
      data-state={feedback ? (right ? 'correct' : 'wrong') : undefined}
      aria-label={question.title}
      placeholder={t('quiz.typeAnswer')}
      onChange={(e) => onChange(e.target.value)}
    />
  );
}

export function NumberInput({ question, answer, onChange, feedback, locked }: InputProps<Extract<ItemQuestion, { type: 'number' }>>) {
  const { t } = useTranslation();
  const right = feedback?.answer !== undefined && typeof answer === 'number' && Math.abs(answer - feedback.answer) <= (feedback.tolerance ?? 0) + 1e-9;
  return (
    <input
      className={styles.textInput}
      type="number"
      step="any"
      inputMode="decimal"
      value={typeof answer === 'number' ? answer : ''}
      disabled={locked}
      data-state={feedback ? (right ? 'correct' : 'wrong') : undefined}
      aria-label={question.title}
      placeholder={t('quiz.enterNumber')}
      onChange={(e) => onChange(e.target.value === '' ? null : Number(e.target.value))}
    />
  );
}
