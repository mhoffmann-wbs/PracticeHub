import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useVocabulary } from '../../catalog/useCatalog';
import type { Catalog } from '../../content/schema';
import type { BatchInput } from '../../data/batches';
import { Button } from '../../ui/Button';
import { Dialog } from '../../ui/Dialog';
import { Field, FormError, FormStack, Input, Select } from '../../ui/Field';
import { useAction } from '../../ui/useAction';
import styles from './Batches.module.css';

export interface BatchFormProps {
  catalog: Catalog;
  title: string;
  submitLabel: string;
  initial?: BatchInput;
  onSubmit: (input: BatchInput) => Promise<unknown>;
  onClose: () => void;
}

/** Create or edit a batch, in a dialog. */
export function BatchForm({ catalog, title, submitLabel, initial, onSubmit, onClose }: BatchFormProps) {
  const { t } = useTranslation();
  const vocab = useVocabulary(catalog);
  const [form, setForm] = useState({
    name: initial?.name ?? '',
    course: initial?.course ?? vocab.courses[0]?.id ?? '',
    startDate: initial?.startDate ?? '',
    endDate: initial?.endDate ?? '',
    instructorEmails: initial?.instructorEmails.join(', ') ?? '',
  });
  const { pending, error, run } = useAction();
  const set = (patch: Partial<typeof form>) => setForm((f) => ({ ...f, ...patch }));
  const formId = 'batch-form';

  const submit = () =>
    void run(() =>
      onSubmit({ ...form, instructorEmails: form.instructorEmails.split(/[\s,;]+/).filter(Boolean) }),
    ).then((r) => r.ok && onClose());

  return (
    <Dialog
      open
      onClose={onClose}
      title={title}
      footer={
        <>
          <Button onClick={onClose}>{t('ui.cancel')}</Button>
          <Button type="submit" form={formId} variant="primary" disabled={pending || !form.name.trim()}>
            {submitLabel}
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
          <Field label={t('batch.name')} hint={t('batch.nameHint')}>
            {(p) => <Input {...p} required maxLength={80} value={form.name} onChange={(e) => set({ name: e.target.value })} />}
          </Field>
          <Field label={t('batch.course')}>
            {(p) => (
              <Select {...p} value={form.course} onChange={(e) => set({ course: e.target.value })}>
                {vocab.courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <div className={styles.dates}>
            <Field label={t('batch.start')}>{(p) => <Input {...p} type="date" value={form.startDate} onChange={(e) => set({ startDate: e.target.value })} />}</Field>
            <Field label={t('batch.end')}>{(p) => <Input {...p} type="date" value={form.endDate} onChange={(e) => set({ endDate: e.target.value })} />}</Field>
          </div>
          <Field label={t('batch.coInstructors')} hint={t('batch.coInstructorsHint')}>
            {(p) => <Input {...p} value={form.instructorEmails} onChange={(e) => set({ instructorEmails: e.target.value })} />}
          </Field>
          <FormError>{error}</FormError>
        </FormStack>
      </form>
    </Dialog>
  );
}
