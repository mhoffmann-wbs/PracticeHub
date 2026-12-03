import { ClipboardCheck, MessageSquare } from 'lucide-react';
import { formatDateTime } from '../../catalog/assignmentText';
import type { TodayItem, TodayPart } from '../../app/today';
import { useSession } from '../../data/session';
import { dueFor, isLate, isToDo, submissionIdFor, submissionsByTask } from '../../data/taskModel';
import { peerToDo } from './peer';

/** Assignments to hand in (required ones under "Due", optional ones under "New") and peer reviews to write. */
export const tasksToday: TodayPart = {
  useItems: (ctx) => {
    const session = useSession();
    if (session.status !== 'signedIn' || session.guest) return [];
    const { tasks, submissions } = session;
    if (!tasks || !submissions) return undefined;
    const byTask = submissionsByTask(submissions);
    const items: TodayItem[] = tasks
      .filter((task) => isToDo(task, byTask.get(task.id)) && submissionIdFor(task, session.user.uid) !== undefined)
      .map((task) => {
        const sub = byTask.get(task.id);
        const due = dueFor(task, sub);
        const note = sub?.status === 'reopened' ? ctx.t('tasks.state.reopened') : isLate(task, sub, ctx.now) ? ctx.t('tasks.late') : due !== null ? ctx.t('tasks.due', { date: formatDateTime(due, ctx.language) }) : undefined;
        return {
          id: `task:${task.batchId}/${task.id}`,
          group: task.optional ? 'new' : 'due',
          type: 'task',
          icon: ClipboardCheck,
          title: task.optional ? `${task.title} (${ctx.t('tasks.optional')})` : task.title,
          href: `/assignments/${task.batchId}/${task.id}`,
          note,
          rank: due ?? Number.MAX_SAFE_INTEGER,
        };
      });
    const peer = peerToDo(session).map((p, i) => ({
      id: `peer:${p.batchId}/${p.taskId}/${p.subId}`,
      group: 'due' as const,
      type: 'task',
      icon: MessageSquare,
      title: ctx.t('tasks.peerItem', { title: tasks.find((x) => x.batchId === p.batchId && x.id === p.taskId)?.title ?? '', n: i + 1 }),
      href: `/assignments/${p.batchId}/${p.taskId}/peer/${p.subId}`,
      rank: Number.MAX_SAFE_INTEGER,
    }));
    return [...items, ...peer];
  },
};
