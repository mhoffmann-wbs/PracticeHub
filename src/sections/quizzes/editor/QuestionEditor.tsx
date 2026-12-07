import { ArrowDown, ArrowUp, EyeOff, Plus, Trash2, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { optionId } from '../../../content/quiz/ids';
import { QUESTION_TYPES, type Question, type QuestionType } from '../../../content/quiz/model';
import { Button, IconButton } from '../../../ui/Button';
import { Card } from '../../../ui/Card';
import { Checkbox, Field, Input, Select } from '../../../ui/Field';
import { Tag } from '../../../ui/Tag';
import { newQuestion } from './drafts';
import styles from './Editor.module.css';

export interface QuestionEditorProps {
  question: Question;
  index: number;
  count: number;
  /** Highlighted (the question a problem report is about). */
  selected?: boolean;
  onChange: (q: Question) => void;
  onMove: (delta: number) => void;
  onDelete: () => void;
  /**
   * Ids of the options as published: they stay when an option's text is edited, so answers given
   * to it still count. Other options' ids follow their text.
   */
  published?: ReadonlySet<string>;
  /** Library quizzes: the question can be hidden from students. */
  canHide?: boolean;
}

export function QuestionEditor({ question: q, index, count, selected, onChange, onMove, onDelete, published, canHide }: QuestionEditorProps) {
  const { t } = useTranslation();
  const idFor = (current: string, text: string) => (published?.has(current) ? current : optionId(text));
  const set = (patch: Partial<Question>) => onChange({ ...q, ...patch } as Question);
  const hasExplanation = q.type !== 'info' && q.type !== 'scale' && q.type !== 'wordcloud';

  return (
    <Card as="li" id={`edit-${q.id}`} className={styles.question} data-selected={selected || undefined} data-hidden={q.hidden || undefined}>
      <div className={styles.questionHead}>
        <strong>{t('editor.questionN', { n: index + 1 })}</strong>
        {q.hidden && (
          <Tag>
            <EyeOff size={14} aria-hidden="true" /> {t('editor.hiddenQuestion')}
          </Tag>
        )}
        <Select
          aria-label={t('editor.type')}
          value={q.type === 'single' && !q.options.some((o) => o.correct) ? 'single' : q.type}
          onChange={(e) => onChange(newQuestion(e.target.value as QuestionType, new Set(), q))}
          className={styles.typeSelect}
        >
          {QUESTION_TYPES.map((type) => (
            <option key={type} value={type}>
              {t(`editor.types.${type}`)}
            </option>
          ))}
        </Select>
        <span className={styles.spacer} />
        <IconButton label={t('editor.moveUp')} icon={<ArrowUp size={18} />} disabled={index === 0} onClick={() => onMove(-1)} />
        <IconButton label={t('editor.moveDown')} icon={<ArrowDown size={18} />} disabled={index === count - 1} onClick={() => onMove(1)} />
        <IconButton label={t('editor.deleteQuestion')} icon={<Trash2 size={18} />} disabled={count === 1} onClick={onDelete} />
      </div>

      <Field label={q.type === 'info' ? t('editor.slideTitle') : t('editor.questionText')}>
        {(p) => <Input {...p} value={q.title} onChange={(e) => set({ title: e.target.value })} />}
      </Field>
      <Field label={t('editor.body')} hint={t('editor.bodyHint')}>
        {(p) => <textarea {...p} className={styles.textarea} rows={q.body ? 4 : 2} value={q.body} onChange={(e) => set({ body: e.target.value })} />}
      </Field>

      {(q.type === 'single' || q.type === 'multi') && (
        <fieldset className={styles.fieldset}>
          <legend>{t('editor.options')}</legend>
          <p className={styles.hint}>{q.type === 'single' ? t('editor.singleHint') : t('editor.multiHint')}</p>
          {q.options.map((o, i) => (
            <div key={i} className={styles.optionRow}>
              <input
                type={q.type === 'single' ? 'radio' : 'checkbox'}
                name={`correct-${q.id}`}
                checked={o.correct}
                aria-label={t('editor.markCorrect', { n: i + 1 })}
                onChange={(e) =>
                  set({ options: q.options.map((x, j) => ({ ...x, correct: q.type === 'single' ? j === i : j === i ? e.target.checked : x.correct })) })
                }
                onClick={() => q.type === 'single' && o.correct && set({ options: q.options.map((x) => ({ ...x, correct: false })) })}
              />
              <Input
                aria-label={t('editor.optionN', { n: i + 1 })}
                value={o.text}
                onChange={(e) => set({ options: q.options.map((x, j) => (j === i ? { ...x, text: e.target.value, id: idFor(x.id, e.target.value) } : x)) })}
              />
              <IconButton label={t('editor.removeOption')} icon={<X size={16} />} disabled={q.options.length <= 2} onClick={() => set({ options: q.options.filter((_, j) => j !== i) })} />
            </div>
          ))}
          <Button size="s" icon={<Plus size={16} />} onClick={() => set({ options: [...q.options, { id: optionId(''), text: '', correct: false }] })}>
            {t('editor.addOption')}
          </Button>
          {q.type === 'multi' && (
            <Checkbox checked={q.scoring === 'partial'} onChange={(e) => set({ scoring: e.target.checked ? 'partial' : 'all' })} label={t('editor.partial')} />
          )}
        </fieldset>
      )}

      {q.type === 'rank' && (
        <fieldset className={styles.fieldset}>
          <legend>{t('editor.items')}</legend>
          {q.items.map((item, i) => (
            <div key={i} className={styles.optionRow}>
              <span className={styles.rankNo}>{i + 1}.</span>
              <Input
                aria-label={t('editor.itemN', { n: i + 1 })}
                value={item.text}
                onChange={(e) => set({ items: q.items.map((x, j) => (j === i ? { text: e.target.value, id: idFor(x.id, e.target.value) } : x)) })}
              />
              <IconButton
                label={t('editor.moveUp')}
                icon={<ArrowUp size={16} />}
                disabled={i === 0}
                onClick={() => set({ items: q.items.map((x, j) => (j === i - 1 ? q.items[i]! : j === i ? q.items[i - 1]! : x)) })}
              />
              <IconButton label={t('editor.removeOption')} icon={<X size={16} />} disabled={q.items.length <= 2} onClick={() => set({ items: q.items.filter((_, j) => j !== i) })} />
            </div>
          ))}
          <Button size="s" icon={<Plus size={16} />} onClick={() => set({ items: [...q.items, { id: optionId(''), text: '' }] })}>
            {t('editor.addItem')}
          </Button>
          <Checkbox checked={q.ordered} onChange={(e) => set({ ordered: e.target.checked })} label={t('editor.ordered')} />
        </fieldset>
      )}

      {q.type === 'text' && (
        <Field label={t('editor.accept')} hint={t('editor.acceptHint')}>
          {(p) => <Input {...p} value={q.accept.join(' | ')} onChange={(e) => set({ accept: e.target.value.split('|').map((a) => a.trim()) })} />}
        </Field>
      )}

      {q.type === 'number' && (
        <div className={styles.row}>
          <Field label={t('editor.answer')}>{(p) => <Input {...p} type="number" step="any" value={q.answer} onChange={(e) => set({ answer: Number(e.target.value) })} />}</Field>
          <Field label={t('editor.tolerance')}>
            {(p) => <Input {...p} type="number" step="any" min={0} value={q.tolerance} onChange={(e) => set({ tolerance: Math.abs(Number(e.target.value)) })} />}
          </Field>
        </div>
      )}

      {q.type === 'scale' && (
        <div className={styles.row}>
          <Field label={t('editor.min')}>{(p) => <Input {...p} type="number" value={q.min} onChange={(e) => set({ min: Math.round(Number(e.target.value)) })} />}</Field>
          <Field label={t('editor.max')}>{(p) => <Input {...p} type="number" value={q.max} onChange={(e) => set({ max: Math.round(Number(e.target.value)) })} />}</Field>
          <Field label={t('editor.low')}>{(p) => <Input {...p} value={q.low ?? ''} onChange={(e) => set({ low: e.target.value || undefined })} />}</Field>
          <Field label={t('editor.high')}>{(p) => <Input {...p} value={q.high ?? ''} onChange={(e) => set({ high: e.target.value || undefined })} />}</Field>
        </div>
      )}

      {q.type === 'wordcloud' && (
        <Field label={t('editor.maxWords')}>
          {(p) => <Input {...p} type="number" min={1} max={10} value={q.max} onChange={(e) => set({ max: Math.max(1, Math.min(10, Math.round(Number(e.target.value)))) })} />}
        </Field>
      )}

      {canHide && (
        <Checkbox checked={!!q.hidden} onChange={(e) => set({ hidden: e.target.checked || undefined })} label={t('editor.hideQuestion')} />
      )}

      {hasExplanation && (
        <Field label={t('editor.explanation')} hint={t('editor.explanationHint')}>
          {(p) => (
            <textarea
              {...p}
              className={styles.textarea}
              rows={2}
              value={'explanation' in q ? (q.explanation ?? '') : ''}
              onChange={(e) => set({ explanation: e.target.value || undefined } as Partial<Question>)}
            />
          )}
        </Field>
      )}
    </Card>
  );
}
