import { slugify } from '../markdown.ts';
import type { Issue } from '../issues.ts';
import { newTaskId, type Warmup, type WarmupTask } from '../warmups/model.ts';

// SQL warmup scripts (docs/plan/10-warmups-sql.md): a tasks file and optionally the same with
// solutions, one block per course day ("-- SQL-2 Warmup: math - CTEs, etc.:"). The warmups open
// in the editor for review.

interface Block {
  series: string;
  order: number;
  title: string;
  lines: string[];
}

const HEADING = /^--\s*([A-Za-z][\w ]*?)-(\d+)\s+Warm-?up:?\s*(.*)$/i;
const NUMBERED = /^--\s*(\d+)\.\s*(.*)$/;
const TIP = /^--\s*Tip:\s*(.*)$/i;
const isComment = (line: string) => /^\s*(--|#)/.test(line);

function blocks(text: string): Block[] {
  const result: Block[] = [];
  for (const line of text.replace(/\r\n?/g, '\n').split('\n')) {
    const heading = HEADING.exec(line.trim());
    if (heading) result.push({ series: heading[1]!.trim(), order: Number(heading[2]), title: heading[3]!.replace(/[:\s]+$/, '').trim(), lines: [] });
    else result.at(-1)?.lines.push(line);
  }
  return result;
}

/** The tasks of a block: numbered comments, or the block's comment text as one task; tips are hints. */
function tasksOf(block: Block, taken: Set<string>): WarmupTask[] {
  const tasks: { title: string; hints: string[] }[] = [];
  const loose: string[] = [];
  const looseHints: string[] = [];
  // Only the comments before the first line of code describe the tasks.
  for (const line of block.lines) {
    const l = line.trim();
    if (l && !isComment(l)) break;
    const numbered = NUMBERED.exec(l);
    const tip = TIP.exec(l);
    if (numbered && numbered[2]) tasks.push({ title: numbered[2].trim(), hints: [] });
    else if (tip) (tasks.at(-1)?.hints ?? looseHints).push(tip[1]!.trim());
    else if (isComment(l) && !/^--\s*\[/.test(l)) {
      const text = l.replace(/^(--|#)\s*/, '').trim();
      if (text) loose.push(text);
    }
  }
  if (!tasks.length && loose.length) tasks.push({ title: loose.join(' '), hints: looseHints });
  return tasks.map((t) => {
    const id = newTaskId(taken);
    taken.add(id);
    return { id, title: t.title, prompt: '', ...(t.hints.length ? { hint: t.hints.join('\n\n') } : {}), starter: '', alternatives: [], check: 'none', columns: 'positions', bonus: false };
  });
}

/** Statements with the comments above them, as written (a statement ends with a line ending in ";"). */
function statements(lines: string[]): string[] {
  const result: string[] = [];
  let current: string[] = [];
  for (const line of lines) {
    if (!current.length && !line.trim()) continue;
    current.push(line);
    if (!isComment(line) && /;\s*(--.*)?$/.test(line)) {
      result.push(current.join('\n').trim());
      current = [];
    }
  }
  if (current.some((l) => l.trim() && !isComment(l))) result.push(current.join('\n').trim());
  return result;
}

/** Adds the solutions of a block: code after "-- n." markers belongs to task n. */
function addSolutions(warmup: Warmup, block: Block, issues: Issue[], file: string) {
  const lines = block.lines;
  // Skip the task description (the comments before the first blank line or line of code).
  let start = 0;
  while (start < lines.length && isComment(lines[start]!.trim())) start++;
  const rest = lines.slice(start);

  const segments: { n: number | null; note: string; lines: string[] }[] = [{ n: null, note: '', lines: [] }];
  for (const line of rest) {
    const marker = NUMBERED.exec(line.trim());
    if (marker) segments.push({ n: Number(marker[1]), note: marker[2]!.trim(), lines: [] });
    else segments.at(-1)!.lines.push(line);
  }
  const numbered = segments.filter((s) => s.n !== null);
  const apply = (task: WarmupTask | undefined, code: string[], note: string) => {
    if (!task) return;
    const [solution, ...alternatives] = code;
    if (!solution) return;
    task.solution = note ? `-- ${note}\n${solution}` : solution;
    task.alternatives = alternatives;
    task.check = 'result';
  };

  const pre = statements(segments[0]!.lines);
  if (!numbered.length) {
    // No markers: the solution (and alternatives) of the only task.
    apply(warmup.tasks[0], pre, '');
    if (warmup.tasks.length > 1) issues.push({ severity: 'warning', file, message: `${block.series}-${block.order}: solutions without "-- n." markers went to the first task` });
    return;
  }
  // Code before the first marker sets things up for the tasks (e.g. a temporary table).
  if (pre.length) warmup.setup = pre.join('\n\n');
  for (const seg of numbered) {
    const task = warmup.tasks[seg.n! - 1];
    if (!task) issues.push({ severity: 'warning', file, message: `${block.series}-${block.order}: a solution for task ${seg.n} that the tasks file doesn't have` });
    apply(task, statements(seg.lines), seg.note);
  }
}

export interface SqlWarmupImport {
  warmups: Warmup[];
  issues: Issue[];
}

export function importSqlWarmups(tasksText: string, solutionText?: string, file = 'warmups.sql'): SqlWarmupImport {
  const issues: Issue[] = [];
  const taken = new Set<string>();
  const solutionBlocks = solutionText ? blocks(solutionText) : [];
  const warmups: Warmup[] = [];
  for (const block of blocks(tasksText)) {
    const tasks = tasksOf(block, taken);
    if (!tasks.length) {
      issues.push({ severity: 'warning', file, message: `${block.series}-${block.order} has no tasks and was skipped` });
      continue;
    }
    const series = `${slugify(block.series)}-warmups`;
    const warmup: Warmup = {
      meta: {
        id: `${slugify(block.series)}-warmup-${block.order}`,
        title: `${block.series}-${block.order} warmup${block.title ? `: ${block.title}` : ''}`,
        courses: [],
        topics: [],
        visibility: 'hidden',
        authors: [],
        language: 'sql',
        packages: [],
        series,
        order: block.order,
      },
      intro: '',
      tasks,
    };
    const solutions = solutionBlocks.find((b) => b.series === block.series && b.order === block.order);
    if (solutions) addSolutions(warmup, solutions, issues, file);
    warmups.push(warmup);
  }
  if (!warmups.length) issues.push({ severity: 'error', file, message: 'no warmups found (blocks start with a comment like "-- SQL-2 Warmup: …")' });
  return { warmups, issues };
}
