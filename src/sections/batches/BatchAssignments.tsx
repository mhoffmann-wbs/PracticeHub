import { BarChart3, ClipboardList, Pencil, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useContentTypes } from '../../app/SectionsContext';
import { describeAssignment } from '../../catalog/assignmentText';
import type { Catalog } from '../../content/schema';
import type { Assignment } from '../../data/assignmentModel';
import { deleteAssignment } from '../../data/assignments';
import type { Live } from '../../data/live';
import type { Batch } from '../../data/schemas';
import { Button, IconButton } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { useConfirm } from '../../ui/Confirm';
import { FormError } from '../../ui/Field';
import { Skeleton } from '../../ui/Skeleton';
import { useAction } from '../../ui/useAction';
import { AssignDialog } from './AssignDialog';
import styles from './Batches.module.css';

/** What the batch has been given: shared items and timed quizzes, with links to the results. */
export function BatchAssignments({ catalog, batch, assignments }: { catalog: Catalog; batch: Batch; assignments: Live<Assignment[]> }) {
  const { t, i18n } = useTranslation();
  const confirm = useConfirm();
  const contentTypes = useContentTypes();
  const [dialog, setDialog] = useState<{ existing?: Assignment }>();
  const remove = useAction();
  const [now] = useState(() => Date.now());

  return (
    <Card as="section" aria-labelledby="assignments-title" className={styles.progressCard}>
      <h2 id="assignments-title">
        <ClipboardList size={20} aria-hidden="true" /> {t('assign.batchTitle')}
      </h2>
      {assignments.status === 'loading' && <Skeleton lines={2} />}
      {assignments.status === 'ready' && assignments.data.length === 0 && <p className={styles.muted}>{t('assign.none')}</p>}
      {assignments.status === 'ready' && assignments.data.length > 0 && (
        <ul className={styles.assignments}>
          {assignments.data.map((a) => {
            const entry = catalog.entries.find((e) => e.key === a.contentKey);
            const type = entry && contentTypes[entry.type];
            const title = entry?.title ?? t('assign.missingItem', { key: a.contentKey });
            return (
              <li key={a.id}>
                <span>
                  {type ? <Link to={type.href(entry.id)}>{title}</Link> : title}
                  <span className={styles.muted}>
                    {describeAssignment(a, t, i18n.language, now)}
                    {a.kind === 'timed' && ` · ${t(`assign.releases.${a.releaseResults}`)}`}
                  </span>
                </span>
                <span className={styles.codeActions}>
                  {a.kind === 'timed' && (
                    <Link to={`/batches/${batch.id}/assignments/${a.id}`} className={styles.resultsLink}>
                      <BarChart3 size={16} aria-hidden="true" /> {t('assign.results')}
                    </Link>
                  )}
                  <IconButton label={t('assign.edit', { title })} icon={<Pencil size={16} />} onClick={() => setDialog({ existing: a })} />
                  <IconButton
                    label={t('assign.remove', { title })}
                    icon={<Trash2 size={16} />}
                    onClick={async () => {
                      if (await confirm(t('assign.confirmRemove', { title, batch: batch.name }), { confirmLabel: t('ui.remove'), danger: true })) void remove.run(() => deleteAssignment(a));
                    }}
                  />
                </span>
              </li>
            );
          })}
        </ul>
      )}
      <FormError>{remove.error}</FormError>
      <Button icon={<Plus size={16} />} disabled={batch.archived} onClick={() => setDialog({})}>
        {t('assign.assignContent')}
      </Button>
      {dialog && <AssignDialog catalog={catalog} batchId={batch.id} existing={dialog.existing} onClose={() => setDialog(undefined)} />}
    </Card>
  );
}
