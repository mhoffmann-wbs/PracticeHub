import { ClipboardCheck } from 'lucide-react';
import type { Section } from '../../app/section';
import { TasksBadge } from './TasksBadge';

// Assignments (step 35): tasks with text and file submissions, rating, sending back, groups and
// peer review. "tasks" in code, "Assignments" in the UI (see src/data/taskModel.ts).
export const tasksSection: Section = {
  id: 'tasks',
  path: 'assignments',
  routes: [
    { index: true, lazy: async () => ({ Component: (await import('./TasksPage')).TasksPage }) },
    { path: 'new', lazy: async () => ({ Component: (await import('./TaskEditorPage')).NewTaskPage }) },
    { path: ':batchId/:taskId', lazy: async () => ({ Component: (await import('./TaskPage')).TaskPage }) },
    { path: ':batchId/:taskId/edit', lazy: async () => ({ Component: (await import('./TaskEditorPage')).EditTaskPage }) },
    { path: ':batchId/:taskId/review/:subId', lazy: async () => ({ Component: (await import('./ReviewPage')).ReviewPage }) },
    { path: ':batchId/:taskId/peer/:subId', lazy: async () => ({ Component: (await import('./PeerReviewPage')).PeerReviewPage }) },
  ],
  nav: { icon: ClipboardCheck, labelKey: 'nav.tasks', order: 45, badge: TasksBadge },
  today: async () => (await import('./today')).tasksToday,
  batchParts: async () => (await import('./batchParts')).taskBatchParts,
};
