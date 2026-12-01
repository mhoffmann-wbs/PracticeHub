import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useContentTypes } from '../../app/SectionsContext';
import type { Catalog, CatalogEntry } from '../../content/schema';
import type { Assignment, ReleaseResults } from '../../data/assignmentModel';
import { createAssignments, updateAssignment, type AssignmentInput } from '../../data/assignments';
import { useAllBatches } from '../../data/batches';
import { Button } from '../../ui/Button';
import { Dialog } from '../../ui/Dialog';
import { Checkbox, Field, FormError, FormStack, Input, Select } from '../../ui/Field';
import { useAction } from '../../ui/useAction';
import styles from './Batches.module.css';

export interface AssignDialogProps {
  catalog: Catalog;
  /** The item to share (from its page); otherwise chosen in the dialog. */
  entry?: CatalogEntry;
  /** The batch to share with (from its page); otherwise chosen in the dialog. */
  batchId?: string;
  /** Edits this assignment: dates and settings only. */
  existing?: Assignment;
  onClose: () => void;
}

const pad = (n: number) => String(n).padStart(2, '0');
/** Values for <input type="date"> and "datetime-local", in local time. */
const toDateInput = (ms: number) => {
  const d = new Date(ms);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};
const toDateTimeInput = (ms: number) => `${toDateInput(ms)}T${pad(new Date(ms).getHours())}:${pad(new Date(ms).getMinutes())}`;
/** Date and time without an offset parse as local time. */
const fromInput = (value: string) => (value ? new Date(value).getTime() : NaN);

const RELEASES: readonly ReleaseResults[] = ['immediately', 'afterClose', 'manual'];

/** Share an item with batches: visible and listed as assigned, or as a timed quiz. */
export function AssignDialog({ catalog, entry, batchId, existing, onClose }: AssignDialogProps) {
  const { t } = useTranslation();
  const contentTypes = useContentTypes();
  const batches = useAllBatches();
  const { pending, error, run } = useAction();
  const [problem, setProblem] = useState<string>();

  // Opens at the next full quarter hour, for an hour.
  const [start] = useState(() => Math.ceil(Date.now() / 900_000) * 900_000);
  const timed = existing?.kind === 'timed' ? existing : undefined;
  const [form, setForm] = useState({
    contentKey: existing?.contentKey ?? entry?.key ?? '',
    batchIds: new Set(existing ? [existing.batchId] : batchId ? [batchId] : []),
    kind: existing?.kind ?? ('share' as Assignment['kind']),
    due: existing?.kind === 'share' && existing.dueAt !== null ? toDateInput(existing.dueAt) : '',
    opens: toDateTimeInput(timed?.opensAt ?? start),
    closes: toDateTimeInput(timed?.closesAt ?? start + 3_600_000),
    duration: timed?.durationMin ? String(timed.durationMin) : '',
    release: timed?.releaseResults ?? ('afterClose' as ReleaseResults),
    singleAttempt: timed?.singleAttempt ?? true,
  });
  const set = (patch: Partial<typeof form>) => {
    setProblem(undefined);
    setForm((f) => ({ ...f, ...patch }));
  };

  const items = useMemo(
    () => catalog.entries.filter((e) => contentTypes[e.type]).sort((a, b) => a.type.localeCompare(b.type) || a.title.localeCompare(b.title)),
    [catalog, contentTypes],
  );
  const isQuiz = form.contentKey.startsWith('quiz:');
  const kind = isQuiz ? form.kind : 'share';
  const activeBatches = batches.status === 'ready' ? batches.data.filter((b) => !b.archived || form.batchIds.has(b.id)) : [];
  const chooseItem = !entry && !existing;
  const chooseBatches = !batchId && !existing;

  const input = (): AssignmentInput | string => {
    if (!form.contentKey) return t('assign.pickItem');
    if (!form.batchIds.size) return t('assign.pickBatch');
    if (kind === 'share') return { kind, dueAt: form.due ? fromInput(`${form.due}T23:59`) : null };
    const opensAt = fromInput(form.opens);
    const closesAt = fromInput(form.closes);
    if (!(opensAt < closesAt)) return t('assign.badWindow');
    const durationMin = form.duration.trim() ? Number(form.duration) : null;
    if (durationMin !== null && !(Number.isInteger(durationMin) && durationMin >= 1 && durationMin <= 600)) return t('assign.badDuration');
    return { kind, opensAt, closesAt, durationMin, releaseResults: form.release, singleAttempt: form.singleAttempt };
  };

  const submit = () => {
    const value = input();
    if (typeof value === 'string') return setProblem(value);
    void run(() => (existing ? updateAssignment(existing, value) : createAssignments(form.contentKey, [...form.batchIds], value))).then((r) => r.ok && onClose());
  };

  const formId = 'assign-form';
  return (
    <Dialog
      open
      onClose={onClose}
      title={existing ? t('assign.editTitle') : t('assign.dialogTitle')}
      footer={
        <>
          <Button onClick={onClose}>{t('ui.cancel')}</Button>
          <Button type="submit" form={formId} variant="primary" disabled={pending}>
            {existing ? t('profile.save') : t('assign.submit')}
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
          {chooseItem ? (
            <Field label={t('assign.item')}>
              {(p) => (
                <Select {...p} value={form.contentKey} onChange={(e) => set({ contentKey: e.target.value })}>
                  <option value="">{t('assign.chooseItem')}</option>
                  {items.map((e) => (
                    <option key={e.key} value={e.key}>
                      {t(contentTypes[e.type]!.labelKey)}: {e.title}
                      {e.visibility === 'hidden' ? ` (${t('assign.hidden')})` : ''}
                    </option>
                  ))}
                </Select>
              )}
            </Field>
          ) : (
            <p className={styles.muted}>{(entry ?? catalog.entries.find((e) => e.key === form.contentKey))?.title ?? form.contentKey}</p>
          )}

          {chooseBatches && (
            <fieldset className={styles.fieldset}>
              <legend>{t('assign.batches')}</legend>
              {batches.status === 'ready' && activeBatches.length === 0 && <p className={styles.muted}>{t('assign.noBatches')}</p>}
              {activeBatches.map((b) => (
                <Checkbox
                  key={b.id}
                  label={b.name}
                  checked={form.batchIds.has(b.id)}
                  onChange={(e) => {
                    const next = new Set(form.batchIds);
                    if (e.target.checked) next.add(b.id);
                    else next.delete(b.id);
                    set({ batchIds: next });
                  }}
                />
              ))}
            </fieldset>
          )}

          {isQuiz && !existing && (
            <fieldset className={styles.fieldset}>
              <legend>{t('assign.kind')}</legend>
              {(['share', 'timed'] as const).map((k) => (
                <label key={k} className={styles.radio}>
                  <input type="radio" name="kind" value={k} checked={kind === k} onChange={() => set({ kind: k })} />
                  <span>
                    <strong>{t(`assign.kinds.${k}`)}</strong>
                    <span className={styles.muted}>{t(`assign.kinds.${k}Hint`)}</span>
                  </span>
                </label>
              ))}
            </fieldset>
          )}

          {kind === 'share' ? (
            <Field label={t('assign.dueDate')}>{(p) => <Input {...p} type="date" value={form.due} onChange={(e) => set({ due: e.target.value })} />}</Field>
          ) : (
            <>
              <div className={styles.dates}>
                <Field label={t('assign.opensAt')}>
                  {(p) => <Input {...p} type="datetime-local" required value={form.opens} onChange={(e) => set({ opens: e.target.value })} />}
                </Field>
                <Field label={t('assign.closesAt')}>
                  {(p) => <Input {...p} type="datetime-local" required value={form.closes} onChange={(e) => set({ closes: e.target.value })} />}
                </Field>
              </div>
              <Field label={t('assign.duration')} hint={t('assign.durationHint')}>
                {(p) => <Input {...p} type="number" min={1} max={600} step={1} inputMode="numeric" value={form.duration} onChange={(e) => set({ duration: e.target.value })} />}
              </Field>
              <Field label={t('assign.release')}>
                {(p) => (
                  <Select {...p} value={form.release} onChange={(e) => set({ release: e.target.value as ReleaseResults })}>
                    {RELEASES.map((r) => (
                      <option key={r} value={r}>
                        {t(`assign.releases.${r}`)}
                      </option>
                    ))}
                  </Select>
                )}
              </Field>
              <Checkbox label={t('assign.singleAttempt')} checked={form.singleAttempt} onChange={(e) => set({ singleAttempt: e.target.checked })} />
            </>
          )}
          <FormError>{problem ?? error}</FormError>
        </FormStack>
      </form>
    </Dialog>
  );
}
