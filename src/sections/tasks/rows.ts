import { isLate, type Rating, type Ratings, type Submission, type Task } from '../../data/taskModel';

// One row per student (individual tasks) or group (group tasks) on the instructor's task page,
// in the batch page's panel and in the CSV export. Pure.

export interface Person {
  uid: string;
  name: string;
  guest?: boolean;
}

export interface TaskRow {
  /** The submission id: the student's uid or the group's id. */
  id: string;
  name: string;
  /** The group's members (group tasks). */
  members: Person[];
  guest: boolean;
  sub: Submission | undefined;
  rating: Rating | undefined;
  late: boolean;
}

export type RowFilter = 'all' | 'todo' | 'submitted' | 'reviewed' | 'reopened';

export function taskRows(task: Task, people: readonly Person[], subs: readonly Submission[], ratings: Ratings, now: number): TaskRow[] {
  const byId = new Map(subs.map((s) => [s.id, s]));
  const row = (id: string, name: string, members: Person[], guest: boolean): TaskRow => {
    const sub = byId.get(id);
    return { id, name, members, guest, sub, rating: ratings[id]?.rating, late: isLate(task, sub, now) };
  };
  if (task.groups) {
    const nameOf = (uid: string) => people.find((p) => p.uid === uid) ?? { uid, name: uid };
    return Object.entries(task.groups)
      .map(([id, g]) => row(id, g.name, g.members.map(nameOf), false))
      .sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
  }
  const rows = people.map((p) => row(p.uid, p.name, [p], !!p.guest));
  // Submissions of students who have left the batch since.
  for (const s of subs) if (!people.some((p) => p.uid === s.id)) rows.push(row(s.id, s.name || s.id, [], false));
  return rows.sort((a, b) => Number(a.guest) - Number(b.guest) || a.name.localeCompare(b.name));
}

export const matches = (r: TaskRow, filter: RowFilter) => filter === 'all' || (filter === 'todo' ? !r.sub : r.sub?.status === filter);

/** Students of the batch who aren't in any group of a group task. */
export function ungrouped(task: Task, people: readonly Person[]): Person[] {
  if (!task.groups) return [];
  const grouped = new Set(Object.values(task.groups).flatMap((g) => g.members));
  return people.filter((p) => !p.guest && !grouped.has(p.uid));
}
