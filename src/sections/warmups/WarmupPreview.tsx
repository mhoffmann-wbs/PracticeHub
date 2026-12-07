import { X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { splitWarmup, type DatasetRef, type Warmup } from '../../content/warmups/model';
import { removeStored } from '../../lib/storage';
import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { Markdown } from '../../ui/Markdown';
import { PythonWarmup } from './PythonWarmup';
import type { TaskProgress } from './state';
import { PreviewMode } from './TaskParts';
import { SqlTasks } from './WarmupPage';
import styles from './Warmups.module.css';

/**
 * An unpublished warmup as students will see it: Run, Check, hints and solutions work, nothing is
 * recorded (progress stays in this component, nothing can be reported).
 */
export function WarmupPreview({ warmup, dataset, onClose }: { warmup: Warmup; dataset: DatasetRef | null; onClose: () => void }) {
  const { t } = useTranslation();
  const { item, key } = useMemo(() => {
    const split = splitWarmup(warmup, `preview:${warmup.meta.id || 'new'}`, warmup.meta.lang ?? 'en', dataset);
    // Every preview starts from the starters.
    removeStored((k) => k === `warmupCode.${split.item.key}`);
    return split;
  }, [warmup, dataset]);
  const loadKey = useMemo(() => () => Promise.resolve(key), [key]);
  const [progress, setProgress] = useState<Record<string, TaskProgress>>({});
  const update = (taskId: string, patch: Partial<TaskProgress>) =>
    setProgress((p) => ({ ...p, [taskId]: { solved: false, attempts: 0, viewed: false, ...p[taskId], ...patch } }));

  return (
    <Card as="section" className={styles.preview} aria-labelledby="warmup-preview">
      <div className={styles.previewHead}>
        <h2 id="warmup-preview">{t('warmupEditor.previewTitle', { title: warmup.meta.title || t('warmupEditor.newTitle') })}</h2>
        <Button size="s" variant="ghost" icon={<X size={16} />} onClick={onClose}>
          {t('warmupEditor.closePreview')}
        </Button>
      </div>
      <p className={styles.muted}>{t('warmupEditor.previewHint')}</p>
      <PreviewMode.Provider value={true}>
        {item.intro && <Markdown source={item.intro} />}
        {item.language === 'python' ? (
          <PythonWarmup item={item} progress={progress} onProgress={update} loadKey={loadKey} />
        ) : (
          <SqlTasks item={item} progress={progress} onProgress={update} loadKey={loadKey} />
        )}
      </PreviewMode.Provider>
    </Card>
  );
}
