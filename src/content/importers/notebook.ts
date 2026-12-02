import { z } from 'zod';
import type { Issue } from '../issues.ts';
import { slugify } from '../markdown.ts';
import { newTaskId, type Warmup, type WarmupTask } from '../warmups/model.ts';

// Jupyter/Colab notebooks (.ipynb) and Jupytext scripts (.py with "# %%" cells) into a Python
// warmup (docs/plan/11-warmups-python.md): Markdown headings like "Exercise 2: …", "Task",
// "Aufgabe" or "Bonus: …" start tasks, cells after a "Hint" heading are the hint, code cells in
// a task are the starter, code before the first task is the setup. An optional second notebook
// with solutions is matched by task order.

export interface Cell {
  type: 'markdown' | 'code';
  source: string;
}

const notebookSchema = z.object({
  cells: z.array(z.object({ cell_type: z.string(), source: z.union([z.string(), z.array(z.string())]) })),
});

/** The cells of an .ipynb (JSON) or a Jupytext .py file. */
export function readCells(text: string): Cell[] {
  const trimmed = text.trimStart();
  if (trimmed.startsWith('{')) {
    const nb = notebookSchema.parse(JSON.parse(trimmed));
    return nb.cells
      .filter((c) => c.cell_type === 'markdown' || c.cell_type === 'code')
      .map((c) => ({ type: c.cell_type as Cell['type'], source: (Array.isArray(c.source) ? c.source.join('') : c.source).replace(/\r\n?/g, '\n') }));
  }
  return readJupytext(text);
}

/** "# %%" starts a code cell, "# %% [markdown]" a Markdown cell whose lines are comments. */
function readJupytext(text: string): Cell[] {
  const cells: { type: Cell['type']; lines: string[] }[] = [];
  for (const line of text.replace(/\r\n?/g, '\n').split('\n')) {
    const marker = /^#\s*%%(.*)$/.exec(line);
    if (marker) cells.push({ type: /\[(markdown|md)\]/.test(marker[1]!) ? 'markdown' : 'code', lines: [] });
    else if (cells.length) cells.at(-1)!.lines.push(line);
    // Text before the first marker (a header) is skipped.
  }
  return cells.map((c) => ({
    type: c.type,
    source: (c.type === 'markdown' ? c.lines.map((l) => l.replace(/^# ?/, '')) : c.lines).join('\n').trim(),
  }));
}

/** A heading on a Markdown cell's first line; "####Exercise" (no space) is tolerated. */
function heading(source: string): { level: number; text: string; rest: string } | null {
  const [first = '', ...rest] = source.trim().split('\n');
  const m = /^(#{1,6})\s*(.*?)\s*#*\s*$/.exec(first);
  return m ? { level: m[1]!.length, text: m[2]!.replace(/\*\*/g, '').trim(), rest: rest.join('\n').trim() } : null;
}

const TASK = /^(?:(bonus(?:\s+bonus)*)|exercise|task|aufgabe|übung|uebung)\b\s*(?:\d+[a-z]?)?\s*[:.)\-–—]?\s*(.*)$/i;
const HINT = /^(?:hints?|tipps?|hinweise?)\s*:?$/i;
/** Code cells that only say where the student's code goes. */
const PLACEHOLDER = /^\s*(#\s*(your|dein|ihr)\s+code(\s+(here|hier))?\.?\s*|pass|\.\.\.)?\s*$/i;

/** Colab and Jupyter write <br> for line breaks; Markdown here has no raw HTML. */
const markdown = (source: string) => source.replace(/(\s*<br\s*\/?>\s*)+/gi, '\n\n').trim();

interface RawTask {
  title: string;
  bonus: boolean;
  prompt: string[];
  hint: string[];
  code: string[];
}

interface Parsed {
  title?: string;
  intro: string[];
  setup: string[];
  tasks: RawTask[];
}

function parseCells(cells: Cell[]): Parsed {
  const parsed: Parsed = { intro: [], setup: [], tasks: [] };
  let inHint = false;
  for (const cell of cells) {
    const task = parsed.tasks.at(-1);
    if (cell.type === 'code') {
      inHint = false;
      if (!cell.source.trim()) continue;
      (task ? task.code : parsed.setup).push(cell.source.trim());
      continue;
    }
    const h = heading(cell.source);
    const taskHeading = h && TASK.exec(h.text);
    if (h && taskHeading) {
      const [, bonus, title] = taskHeading;
      parsed.tasks.push({ title: title || h.text, bonus: !!bonus, prompt: h.rest ? [h.rest] : [], hint: [], code: [] });
      inHint = false;
    } else if (h && HINT.test(h.text)) {
      inHint = true;
      if (task && h.rest) task.hint.push(h.rest);
    } else if (task) (inHint ? task.hint : task.prompt).push(cell.source);
    else if (h && h.level === 1 && !parsed.title && !parsed.intro.length) {
      parsed.title = h.text;
      if (h.rest) parsed.intro.push(h.rest);
    } else parsed.intro.push(cell.source);
  }
  return parsed;
}

/** pandas, scikit-learn, … from imports and the usual aliases (hints often use sns. without importing it). */
export function detectPackages(code: string): string[] {
  const found = new Set<string>();
  const add = (name: string) => found.add(name);
  for (const [, mod] of code.matchAll(/^\s*(?:from|import)\s+([A-Za-z_]\w*)/gm)) {
    const pkg = { sklearn: 'scikit-learn', pandas: 'pandas', numpy: 'numpy', matplotlib: 'matplotlib', seaborn: 'seaborn', scipy: 'scipy', statsmodels: 'statsmodels' }[mod!];
    if (pkg) add(pkg);
  }
  if (/\bpd\./.test(code)) add('pandas');
  if (/\bnp\./.test(code)) add('numpy');
  if (/\bplt\./.test(code)) add('matplotlib');
  if (/\bsns\./.test(code)) add('seaborn');
  const order = ['pandas', 'numpy', 'scipy', 'scikit-learn', 'statsmodels', 'matplotlib', 'seaborn'];
  return [...found].sort((a, b) => order.indexOf(a) - order.indexOf(b));
}

/** URLs the code reads data from; f-strings are filled in from simple string assignments. */
export function findDataUrls(code: string): { url: string; literal: string }[] {
  const vars = new Map<string, string>();
  for (const [, name, value] of code.matchAll(/^\s*([A-Za-z_]\w*)\s*=\s*["']([^"'\n]*)["']\s*$/gm)) vars.set(name!, value!);
  const urls: { url: string; literal: string }[] = [];
  for (const [literal, f, , raw] of code.matchAll(/\b(f?)(["'])(https?:\/\/[^"'\s]+)\2/g)) {
    const url = f ? raw!.replace(/\{(\w+)\}/g, (all, name: string) => vars.get(name) ?? all) : raw!;
    if (!/\{\w+\}/.test(url)) urls.push({ url, literal });
  }
  return urls;
}

/** The setup reading a snapshot (/data/<file>) instead of the URL written as `literal`. */
export const withSnapshot = (setup: string, literal: string, file: string) => setup.split(literal).join(JSON.stringify(`/data/${file}`));

export interface NotebookImport {
  warmup?: Warmup;
  issues: Issue[];
}

/** A file name like "python-kmeans.ipynb" as a title: "Python kmeans". */
const titleOf = (file: string) => {
  const base = file.replace(/^.*[/\\]/, '').replace(/\.(ipynb|py)$/i, '').replace(/[-_]+/g, ' ').trim();
  return base.charAt(0).toUpperCase() + base.slice(1);
};

export function importNotebook(text: string, solutionText?: string, file = 'notebook.ipynb'): NotebookImport {
  const issues: Issue[] = [];
  let parsed: Parsed;
  try {
    parsed = parseCells(readCells(text));
  } catch {
    return { issues: [{ severity: 'error', file, message: 'not a notebook: expected an .ipynb file or a .py file with "# %%" cells' }] };
  }
  if (!parsed.tasks.length) return { issues: [{ severity: 'error', file, message: 'no tasks found (Markdown headings like "## Exercise 1: …", "Task", "Aufgabe" or "Bonus")' }] };

  let solutions: Parsed | undefined;
  if (solutionText !== undefined) {
    try {
      solutions = parseCells(readCells(solutionText));
    } catch {
      issues.push({ severity: 'warning', file, message: 'the solutions file is not a notebook and was ignored' });
    }
    if (solutions && solutions.tasks.length !== parsed.tasks.length) {
      issues.push({ severity: 'warning', file, message: `the solutions have ${solutions.tasks.length} tasks, the tasks file ${parsed.tasks.length}: matched by order` });
    }
  }

  const taken = new Set<string>();
  const tasks = parsed.tasks.map((raw, i): WarmupTask => {
    const id = newTaskId(taken);
    taken.add(id);
    const starter = raw.code.filter((c) => !PLACEHOLDER.test(c)).join('\n\n');
    const solution = solutions?.tasks[i]?.code.filter((c) => !PLACEHOLDER.test(c)).join('\n\n');
    const hint = markdown(raw.hint.join('\n\n'));
    return {
      id,
      title: raw.title.replace(/\s*\n\s*/g, ' '),
      prompt: markdown(raw.prompt.join('\n\n')),
      ...(hint ? { hint } : {}),
      // Students see where their code goes, as in the notebook.
      starter: starter || '# Your code here',
      ...(solution ? { solution } : {}),
      alternatives: [],
      check: 'none',
      columns: 'positions',
      bonus: raw.bonus,
    };
  });

  const setup = parsed.setup.join('\n\n');
  const allCode = [setup, ...tasks.flatMap((t) => [t.starter, t.solution ?? '', t.hint ?? ''])].join('\n');
  for (const { url } of findDataUrls(setup)) {
    issues.push({ severity: 'warning', file, message: `the setup reads ${url}: snapshot it into a dataset, so the warmup doesn't depend on an outside file` });
  }
  const title = parsed.title ?? titleOf(file);
  return {
    warmup: {
      meta: {
        id: slugify(title),
        title,
        courses: [],
        topics: [],
        visibility: 'public',
        authors: [],
        language: 'python',
        packages: detectPackages(allCode),
      },
      intro: markdown(parsed.intro.join('\n\n')),
      ...(setup ? { setup } : {}),
      tasks,
    },
    issues,
  };
}
