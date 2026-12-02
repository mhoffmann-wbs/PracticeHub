import { useTranslation } from 'react-i18next';
import type { ContentDashboard, ItemInsightsProps, StudentItemProps } from '../../app/dashboard';
import { useContentItem } from '../../catalog/useCatalog';
import { warmupItemSchema } from '../../content/warmups/model';
import { Skeleton } from '../../ui/Skeleton';
import { InlineMarkdown } from '../quizzes/player/inputs';
import { taskProgressSchema, type TaskProgress } from './state';
import styles from './Warmups.module.css';

// Warmups on the instructor dashboard: a student's solved tasks and viewed solutions, and the
// tasks the batch struggles with (failed checks, solutions viewed).

const tasksOf = (details: Record<string, unknown>): Record<string, TaskProgress> =>
  Object.fromEntries(
    Object.entries(details).flatMap(([id, value]) => {
      const parsed = taskProgressSchema.safeParse(value);
      return parsed.success ? [[id, parsed.data]] : [];
    }),
  );

function StudentItem({ entry, progress }: StudentItemProps) {
  const { t } = useTranslation();
  const tasks = Object.values(tasksOf(progress.details));
  return (
    <span>
      {t('dashboard.warmup.student', {
        solved: tasks.filter((x) => x.solved).length,
        total: entry.count ?? tasks.length,
        viewed: tasks.filter((x) => x.viewed).length,
        checks: tasks.reduce((n, x) => n + x.attempts, 0),
      })}
    </span>
  );
}

function ItemInsights({ catalog, entry, students, progress }: ItemInsightsProps) {
  const { t } = useTranslation();
  const item = useContentItem(catalog, entry, warmupItemSchema);
  if (item.status === 'error') return <p role="alert">{t('dashboard.loadError')}</p>;
  if (item.status !== 'ready') return <Skeleton lines={6} />;

  const perStudent = Object.values(progress).map((p) => tasksOf(p.details));
  const rows = item.item.tasks.map((task, index) => {
    const mine = perStudent.flatMap((tasks) => tasks[task.id] ?? []);
    return {
      task,
      index,
      solved: mine.filter((x) => x.solved).length,
      // A solved task's last check passed; every other check failed.
      failed: mine.reduce((n, x) => n + Math.max(0, x.attempts - (x.solved && task.check !== 'none' ? 1 : 0)), 0),
      viewed: mine.filter((x) => x.viewed).length,
    };
  });
  const hardest = [...rows].sort((a, b) => b.failed + b.viewed - (a.failed + a.viewed) || a.index - b.index);
  return (
    <>
      <p>{t('dashboard.warmup.summary', { opened: perStudent.length, total: students.length })}</p>
      <div className={styles.tableScroll} tabIndex={0} role="region" aria-label={t('dashboard.warmup.tasks')}>
        <table className={styles.table}>
          <caption className={styles.caption}>{t('dashboard.warmup.tasks')}</caption>
          <thead>
            <tr>
              <th scope="col">{t('dashboard.warmup.task')}</th>
              <th scope="col">{t('dashboard.warmup.solved')}</th>
              <th scope="col">{t('dashboard.warmup.failed')}</th>
              <th scope="col">{t('dashboard.warmup.viewed')}</th>
            </tr>
          </thead>
          <tbody>
            {hardest.map(({ task, index, solved, failed, viewed }) => (
              <tr key={task.id}>
                <th scope="row">
                  {index + 1}. <InlineMarkdown text={task.title} />
                </th>
                <td data-number>{solved}</td>
                <td data-number>{task.check === 'none' ? '–' : failed}</td>
                <td data-number>{viewed}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

export const warmupDashboard: ContentDashboard = { StudentItem, ItemInsights };
