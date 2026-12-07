import { CircleCheck } from 'lucide-react';
import { createContext, useContext } from 'react';
import { useTranslation } from 'react-i18next';
import type { WarmupKey, WarmupTaskItem } from '../../content/warmups/model';
import { Button } from '../../ui/Button';
import { useConfirm } from '../../ui/Confirm';
import { Markdown } from '../../ui/Markdown';
import { Tag } from '../../ui/Tag';
import { InlineMarkdown } from '../quizzes/player/inputs';
import { ReportButton } from '../reports/ReportButton';
import type { TaskProgress } from './state';
import styles from './Warmups.module.css';

// Parts of a task card that SQL and Python tasks share.

export const taskHeadingId = (task: WarmupTaskItem) => `task-${task.id}`;

/** True in an editor's preview: the warmup isn't published, so there is nothing to report on yet. */
export const PreviewMode = createContext(false);

export function TaskReport({ contentKey, task }: { contentKey: string; task: WarmupTaskItem }) {
  return useContext(PreviewMode) ? null : <ReportButton contentKey={contentKey} itemId={task.id} excerpt={task.title} />;
}

/** Number, title, "Bonus" and "Solved". */
export function TaskHeading({ task, index, progress }: { task: WarmupTaskItem; index: number; progress: TaskProgress }) {
  const { t } = useTranslation();
  return (
    <div className={styles.taskHead}>
      <h2 id={taskHeadingId(task)} className={styles.taskTitle}>
        <span className={styles.taskNumber}>{index + 1}</span> <InlineMarkdown text={task.title} />
      </h2>
      {task.bonus && <Tag>{t('warmup.bonus')}</Tag>}
      {progress.solved && (
        <span className={styles.solved}>
          <CircleCheck size={18} aria-hidden="true" /> {t('warmup.solved')}
        </span>
      )}
    </div>
  );
}

/** Asks before showing a solution the student hasn't tried yet; records that it was viewed. */
export function useShowSolution(task: WarmupTaskItem, progress: TaskProgress, onProgress: (patch: Partial<TaskProgress>, explicit?: boolean) => void, loadKey: () => Promise<WarmupKey>) {
  const { t } = useTranslation();
  const confirm = useConfirm();
  return async (): Promise<WarmupKey['tasks'][string] | undefined> => {
    if (!progress.attempts && !progress.solved && !(await confirm(t('warmup.confirmSolution')))) return undefined;
    const key = await loadKey();
    if (!progress.viewed) onProgress({ viewed: true }, true);
    return key.tasks[task.id] ?? { alternatives: [] };
  };
}

export function SolutionPanel({ solution, language, onUse }: { solution: { solution?: string; alternatives: string[] }; language: string; onUse: (code: string) => void }) {
  const { t } = useTranslation();
  const fenced = (code: string) => `\`\`\`${language}\n${code}\n\`\`\``;
  return (
    <div className={styles.solution}>
      <h3>{t('warmup.solution')}</h3>
      {solution.solution && <Markdown source={fenced(solution.solution)} />}
      {solution.alternatives.map((alt, i) => (
        <div key={i}>
          <h4>{t('warmup.alternative', { n: i + 1 })}</h4>
          <Markdown source={fenced(alt)} />
        </div>
      ))}
      {solution.solution && (
        <Button size="s" onClick={() => onUse(solution.solution!)}>
          {t('warmup.useSolution')}
        </Button>
      )}
    </div>
  );
}
