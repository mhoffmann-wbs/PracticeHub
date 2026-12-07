import { Download, HardDrive, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { formatDateTime } from '../../catalog/assignmentText';
import { cleanFileName, zipFiles, type NamedFile } from '../../data/taskFiles';
import { filesDeleted, filesRound, taskStorage, type StorageEstimate, type Submission, type Task } from '../../data/taskModel';
import { deleteTaskFiles, loadFiles } from '../../data/tasks';
import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { useConfirm } from '../../ui/Confirm';
import { FormError } from '../../ui/Field';
import { useToast } from '../../ui/Toast';
import { useAction } from '../../ui/useAction';
import { formatBytes } from './parts';
import type { TaskRow } from './rows';
import styles from './Tasks.module.css';

// Storage of an assignment (step 37): an estimate of what it takes of Firestore's 1 GiB, all files
// as one download, and deleting the files of an archived assignment.

/** Firestore's free storage (Spark plan). */
export const FIRESTORE_FREE_BYTES = 1024 ** 3;

export function StorageText({ estimate }: { estimate: StorageEstimate }) {
  const { t } = useTranslation();
  const percent = (estimate.total / FIRESTORE_FREE_BYTES) * 100;
  return (
    <>
      {t(estimate.approximate ? 'tasks.storage.estimateUpTo' : 'tasks.storage.estimate', { total: formatBytes(estimate.total), files: formatBytes(estimate.files) })}{' '}
      {t('tasks.storage.share', { percent: percent < 0.1 ? '< 0.1' : percent.toFixed(1) })}
    </>
  );
}

function save(name: string, bytes: Uint8Array) {
  const url = URL.createObjectURL(new Blob([bytes as BlobPart], { type: 'application/zip' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Every submission's current files in one zip, one folder per student or group. No size limit here: it stays on the computer. */
async function downloadAll(task: Task, rows: readonly TaskRow[]): Promise<number> {
  const all: NamedFile[] = [];
  for (const r of rows) {
    const sub = r.sub;
    if (!sub?.files.length || filesDeleted(task, sub)) continue;
    const folder = cleanFileName(r.name).replace(/[^\p{L}\p{N} ._-]/gu, '_') || r.id;
    for (const f of await loadFiles(sub, filesRound(sub))) all.push({ name: `${folder}/${f.name}`, bytes: f.bytes });
  }
  if (all.length) save(`${cleanFileName(task.title)}.zip`, zipFiles(all, Infinity));
  return all.length;
}

export function StorageCard({ task, subs, rows, owner }: { task: Task; subs: readonly Submission[]; rows: readonly TaskRow[]; owner: boolean }) {
  const { t, i18n } = useTranslation();
  const confirm = useConfirm();
  const toast = useToast();
  const action = useAction();
  const [downloading, setDownloading] = useState(false);
  const estimate = taskStorage(task, subs);
  const withFiles = subs.filter((s) => s.files.length && !filesDeleted(task, s));
  return (
    <Card as="section" aria-labelledby="storage-title">
      <h2 id="storage-title">
        <HardDrive size={18} aria-hidden="true" /> {t('tasks.storage.title')}
      </h2>
      <div className={styles.stack}>
        <p>
          <StorageText estimate={estimate} />
        </p>
        {task.filesDeletedAt !== null && <p className={styles.muted}>{t('tasks.storage.deletedOn', { date: formatDateTime(task.filesDeletedAt, i18n.language) })}</p>}
        <div className={styles.actions}>
          <Button
            icon={<Download size={16} />}
            disabled={downloading || !withFiles.length}
            onClick={() => {
              setDownloading(true);
              void action.run(() => downloadAll(task, rows)).then((r) => {
                setDownloading(false);
                if (r.ok && !r.value) toast(t('tasks.storage.nothingToDownload'));
              });
            }}
          >
            {downloading ? t('tasks.storage.downloading') : t('tasks.storage.downloadAll')}
          </Button>
          {owner && task.status === 'archived' && (
            <Button
              variant="danger"
              icon={<Trash2 size={16} />}
              disabled={action.pending || !withFiles.length}
              onClick={async () => {
                if (await confirm(t('tasks.storage.confirmDelete', { count: withFiles.length, size: formatBytes(estimate.files) }), { confirmLabel: t('ui.delete'), danger: true })) {
                  void action.run(() => deleteTaskFiles(task, withFiles)).then((r) => r.ok && toast(t('tasks.storage.deleted')));
                }
              }}
            >
              {t('tasks.storage.deleteFiles')}
            </Button>
          )}
        </div>
        {owner && task.status !== 'archived' && withFiles.length > 0 && <p className={styles.muted}>{t('tasks.storage.deleteHint')}</p>}
        <FormError>{action.error}</FormError>
      </div>
    </Card>
  );
}
