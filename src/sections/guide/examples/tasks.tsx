import { useState, type ComponentType } from 'react';
import { useTranslation } from 'react-i18next';
import { RATINGS, type Submission, type Task } from '../../../data/taskModel';
import { Card } from '../../../ui/Card';
import { DueText, TaskTags } from '../../tasks/parts';
import styles from '../../tasks/Tasks.module.css';
import { useDemo } from './demo';

// Examples of assignments: a student's list and the rating an instructor chooses.

const HOUR = 3_600_000;

const task = (title: string, now: number, extra: Partial<Task> = {}): Task => ({
  id: 'demo',
  batchId: 'demo',
  title,
  body: '',
  dueAt: now + 2 * 24 * HOUR,
  optional: false,
  answer: 'both',
  accept: [],
  showRating: true,
  resources: [],
  starter: null,
  owners: [],
  groups: null,
  peerReview: 0,
  peerStarted: false,
  filesDeletedAt: null,
  status: 'published',
  createdBy: 'instructor',
  createdAt: now - 7 * 24 * HOUR,
  updatedAt: now - 7 * 24 * HOUR,
  ...extra,
});

const submission = (now: number, extra: Partial<Submission>): Submission => ({
  id: 'student',
  batchId: 'demo',
  taskId: 'demo',
  members: ['student'],
  round: 1,
  status: 'submitted',
  text: '',
  files: [],
  submittedAt: now - HOUR,
  submittedBy: 'student',
  name: 'Aylin',
  dueAt: null,
  feedback: null,
  rating: null,
  reviewedAt: null,
  updatedAt: now - HOUR,
  ...extra,
});

function TaskList() {
  const demo = useDemo();
  const [now] = useState(() => Date.now());
  const rows: { task: Task; sub?: Submission }[] = [
    { task: task(demo.l({ en: 'Revise the join query', de: 'Join-Abfrage überarbeiten' }), now), sub: submission(now, { status: 'reopened', round: 2, dueAt: now + 3 * 24 * HOUR }) },
    { task: task(demo.l({ en: 'Customer segments with k-means', de: 'Kundensegmente mit k-Means' }), now, { dueAt: now - 24 * HOUR }) },
    { task: task(demo.l({ en: 'Explore the museum dataset', de: 'Den Museumsdatensatz erkunden' }), now, { optional: true, dueAt: null, groups: {} }) },
    { task: task(demo.l({ en: 'Cleaning the sales data', de: 'Verkaufsdaten bereinigen' }), now), sub: submission(now, { status: 'reviewed', rating: 'partial', feedback: 'x' }) },
  ];
  return (
    <ul className={styles.stack} style={{ listStyle: 'none', padding: 0 }}>
      {rows.map((r) => (
        <li key={r.task.title}>
          <Card>
            <div className={styles.stack}>
              <strong>{r.task.title}</strong>
              <TaskTags task={r.task} sub={r.sub} now={now} />
              <span className={styles.muted}>
                <DueText task={r.task} sub={r.sub} />
              </span>
            </div>
          </Card>
        </li>
      ))}
    </ul>
  );
}

function RatingChoice() {
  const { t } = useTranslation();
  const [rating, setRating] = useState<string>('partial');
  return (
    <fieldset className={styles.ratings}>
      <legend>{t('tasks.ratingLabel')}</legend>
      {RATINGS.map((r) => (
        <label key={r} className={styles.rating}>
          <input type="radio" name="demo-rating" value={r} checked={rating === r} onChange={() => setRating(r)} />
          {t(`tasks.ratings.${r}`)}
        </label>
      ))}
    </fieldset>
  );
}

export const examples: Record<string, ComponentType> = {
  'task-list': TaskList,
  'task-rating': RatingChoice,
};
