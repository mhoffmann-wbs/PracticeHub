import { Flag } from 'lucide-react';
import { createContext, useContext, useState, useSyncExternalStore } from 'react';
import { useTranslation } from 'react-i18next';
import { catalogStore } from '../../catalog/store';
import type { CatalogEntry } from '../../content/schema';
import { REPORT_CATEGORIES, WHOLE_ITEM, type ReportCategory } from '../../data/reportModel';
import { createReport } from '../../data/reports';
import { useSession } from '../../data/session';
import { Button } from '../../ui/Button';
import { Dialog } from '../../ui/Dialog';
import { Field, FormError, FormStack } from '../../ui/Field';
import { useToast } from '../../ui/Toast';
import { useAction } from '../../ui/useAction';
import styles from './Reports.module.css';

/** The content item whose questions are shown below (quiz pages); question views read it. */
export const ReportTarget = createContext<string | undefined>(undefined);

export interface ReportButtonProps {
  /** The item's content key; the surrounding ReportTarget when omitted. */
  contentKey?: string;
  /** The question, card or task. */
  itemId: string;
  /** Its text (title or front), kept with the report. */
  excerpt: string;
  /** The button's text; "Report a problem" when omitted. */
  label?: string;
}

/**
 * "Report a problem" for a question, card or task. Only for content from the repository (not
 * the student's own quizzes and packs) and only when signed in.
 */
export function ReportButton({ contentKey, itemId, excerpt, label }: ReportButtonProps) {
  const { t } = useTranslation();
  const target = useContext(ReportTarget);
  const key = contentKey ?? target;
  const session = useSession();
  const catalog = useSyncExternalStore(catalogStore.subscribe, catalogStore.getState);
  const [open, setOpen] = useState(false);
  // Guests can't report (reports need an account for the rate limit and the reply).
  if (!key || session.status !== 'signedIn' || session.guest || catalog.status !== 'ready' || !catalog.catalog.entries.some((e) => e.key === key)) return null;
  return (
    <>
      <Button size="s" variant="ghost" icon={<Flag size={16} />} className={styles.reportButton} onClick={() => setOpen(true)}>
        {label ?? t('reports.report')}
      </Button>
      {open && <ReportDialog input={{ contentKey: key, itemId, excerpt, version: catalog.catalog.version }} onClose={() => setOpen(false)} />}
    </>
  );
}

/** "Report a problem with this page" for a whole item: a material page, a quiz, pack or warmup as a whole. */
export function ItemReportButton({ entry }: { entry: Pick<CatalogEntry, 'key' | 'title'> }) {
  const { t } = useTranslation();
  return <ReportButton contentKey={entry.key} itemId={WHOLE_ITEM} excerpt={entry.title} label={t('reports.reportItem')} />;
}

function ReportDialog({ input, onClose }: { input: { contentKey: string; itemId: string; excerpt: string; version: string }; onClose: () => void }) {
  const { t } = useTranslation();
  const toast = useToast();
  const { pending, error, run } = useAction();
  const [category, setCategory] = useState<ReportCategory>();
  const [message, setMessage] = useState('');
  const [problem, setProblem] = useState<string>();

  const submit = async () => {
    if (!category) return setProblem(t('reports.chooseCategory'));
    if (category === 'other' && !message.trim()) return setProblem(t('reports.describe'));
    const result = await run(() => createReport({ ...input, category, message }));
    if (!result.ok) return;
    toast(t('reports.sent'), 'success');
    onClose();
  };

  const formId = 'report-form';
  return (
    <Dialog
      open
      onClose={onClose}
      title={t('reports.dialogTitle')}
      footer={
        <>
          <Button onClick={onClose}>{t('ui.cancel')}</Button>
          <Button type="submit" form={formId} variant="primary" disabled={pending}>
            {t('reports.send')}
          </Button>
        </>
      }
    >
      <form
        id={formId}
        onSubmit={(e) => {
          e.preventDefault();
          void submit();
        }}
      >
        <FormStack>
          {input.excerpt && <p className={styles.excerpt}>{input.excerpt}</p>}
          <fieldset className={styles.fieldset}>
            <legend>{t('reports.whatsWrong')}</legend>
            {REPORT_CATEGORIES.map((c) => (
              <label key={c} className={styles.radio}>
                <input
                  type="radio"
                  name="category"
                  value={c}
                  checked={category === c}
                  onChange={() => {
                    setCategory(c);
                    setProblem(undefined);
                  }}
                />
                {t(`reports.category.${c}`)}
              </label>
            ))}
          </fieldset>
          <Field label={t('reports.message')} hint={t('reports.messageHint')}>
            {(p) => (
              <textarea
                {...p}
                className={styles.textarea}
                rows={4}
                maxLength={1000}
                value={message}
                onChange={(e) => {
                  setMessage(e.target.value);
                  setProblem(undefined);
                }}
              />
            )}
          </Field>
          <FormError>{problem ?? error}</FormError>
        </FormStack>
      </form>
    </Dialog>
  );
}
