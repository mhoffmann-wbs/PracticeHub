import { EyeOff, Share2 } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { describeAssignment } from '../../catalog/assignmentText';
import { versionsOf } from '../../catalog/translations';
import { LanguageFlags } from '../../ui/LanguageFlags';
import type { Catalog, CatalogEntry } from '../../content/schema';
import { useAllAssignments } from '../../data/assignments';
import { useAllBatches } from '../../data/batches';
import { Button } from '../../ui/Button';
import { Tag } from '../../ui/Tag';
import { AssignDialog } from './AssignDialog';
import styles from './Batches.module.css';

/**
 * For instructors on an item's page: whether it's hidden, which batches have it, and "Share with
 * batch…". A share of any language version shares them all (step 38), so all are listed; those
 * made through another version carry its flag.
 */
export function ItemSharing({ catalog, entry }: { catalog: Catalog; entry: CatalogEntry }) {
  const { t, i18n } = useTranslation();
  const [open, setOpen] = useState(false);
  const assignments = useAllAssignments();
  const batches = useAllBatches();
  const [now] = useState(() => Date.now());
  const versions = versionsOf(catalog.entries, entry);
  const mine = assignments.status === 'ready' ? assignments.data.filter((a) => versions.some((v) => v.key === a.contentKey)) : [];
  const otherLang = (key: string) => (key === entry.key ? undefined : versions.find((v) => v.key === key)?.lang);
  const batchName = (id: string) => (batches.status === 'ready' ? batches.data.find((b) => b.id === id)?.name : undefined) ?? '…';

  return (
    <div className={styles.sharing} aria-label={t('assign.sharing')} role="group">
      {entry.visibility === 'hidden' && (
        <Tag>
          <EyeOff size={14} aria-hidden="true" /> {t('assign.hidden')}
        </Tag>
      )}
      <span className={styles.muted}>
        {assignments.status !== 'ready'
          ? '…'
          : mine.length === 0
            ? t('assign.notSharedYet')
            : t('assign.sharedWith')}
      </span>
      {mine.map((a) => (
        <Link key={`${a.batchId}/${a.id}`} to={a.kind === 'timed' ? `/batches/${a.batchId}/assignments/${a.id}` : `/batches/${a.batchId}`} className={styles.sharedLink}>
          {batchName(a.batchId)} <span className={styles.muted}>({describeAssignment(a, t, i18n.language, now)})</span>
          {otherLang(a.contentKey) && <LanguageFlags langs={[otherLang(a.contentKey)!]} />}
        </Link>
      ))}
      <Button size="s" icon={<Share2 size={16} />} onClick={() => setOpen(true)}>
        {t('assign.share')}
      </Button>
      {open && <AssignDialog catalog={catalog} entry={entry} onClose={() => setOpen(false)} />}
    </div>
  );
}
