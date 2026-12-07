import { z } from 'zod';
import type { Issue } from '../issues.ts';
import { slugify } from '../markdown.ts';
import { newTaskId, type Warmup, type WarmupTask } from '../warmups/model.ts';

// Jupyter/Colab notebooks (.ipynb) and Jupytext scripts (.py with "# %%" cells) into a Python
// warmup (docs/plan/11-warmups-python.md): Markdown headings like "Exercise 2: …", "Task",
// "Question", "Aufgabe" or "Bonus: …" start tasks (numbered headings like "1. …" too, in a notebook
// without such words), cells after a "Hint" heading are the hint, code cells in a task are the
// starter, code before the first task is the setup. An optional second notebook with solutions is
// matched by task order.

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

const TASK = /^(?:(bonus(?:\s+bonus)*)|exercise|task|question|aufgabe|übung|uebung|frage)\b\s*(?:\d+[a-z]?)?\s*[:.)\-–—]?\s*(.*)$/i;
/** "1. Loop through …": a task only in notebooks whose headings don't say "Exercise" and the like. */
const NUMBERED = /^()\d+[a-z]?[.)]\s+(.+)$/i;
const HINT = /^(?:hints?|tipps?|hinweise?)\s*:?$/i;
/** Code cells that only say where the student's code goes. */
const PLACEHOLDER = /^\s*(#\s*(your|dein|ihr)\s+code(\s+(here|hier))?\.?\s*|pass|\.\.\.)?\s*$/i;
/** Solution code without the placeholder line its cell started with ("# Your code here\nx = 1"). */
const solutionCode = (cells: string[]) =>
  cells
    .map((c) => c.replace(/^\s*#\s*(your|dein|ihr)\s+code(\s+(here|hier))?\.?[ \t]*\n+/i, ''))
    .filter((c) => !PLACEHOLDER.test(c))
    .join('\n\n');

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
  const headings = cells.flatMap((c) => (c.type === 'markdown' ? [heading(c.source)] : [])).filter((h) => h !== null);
  // A "Bonus: …" heading alone doesn't rule out numbered tasks.
  const numbered = !headings.some((h) => {
    const m = TASK.exec(h.text);
    return m && !m[1];
  });
  const taskOf = (text: string) => TASK.exec(text) ?? (numbered ? NUMBERED.exec(text) : null);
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
    const taskHeading = h && taskOf(h.text);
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

export interface DataUrl {
  /** Where the data can be downloaded (a Google Drive file's download link rather than its page). */
  url: string;
  /** The string literal in the code, quotes included. */
  literal: string;
  /** The variable the literal is assigned to, if any (`orders_url = "…"`). */
  variable?: string;
}

const DRIVE_FILE = /^https:\/\/drive\.google\.com\/file\/d\/([\w-]+)/;
/** Colab notebooks turn a Drive file's page into its download link: `"…uc?export=download&id=" + url.split("/")[-2]`. */
const DRIVE_HELPER = /(["'])https:\/\/drive\.google\.com\/uc\?export=download&id=\1\s*\+\s*([A-Za-z_]\w*)\.split\((["'])\/\3\)\[-2\]/g;

/** URLs the code reads data from; f-strings are filled in from simple string assignments. */
export function findDataUrls(code: string): DataUrl[] {
  const vars = new Map<string, string>();
  for (const [, name, value] of code.matchAll(/^\s*([A-Za-z_]\w*)\s*=\s*["']([^"'\n]*)["']\s*$/gm)) vars.set(name!, value!);
  const urls: DataUrl[] = [];
  for (const m of code.matchAll(/(?<![\w])(f?)(["'])(https?:\/\/[^"'\s]+)\2/g)) {
    const [literal, f, , raw] = m;
    const filled = f ? raw!.replace(/\{(\w+)\}/g, (all, name: string) => vars.get(name) ?? all) : raw!;
    // The helper's prefix ("…&id=") is not data of its own.
    if (/\{\w+\}/.test(filled) || /[?&]id=$/.test(filled) || urls.some((u) => u.literal === literal)) continue;
    const drive = DRIVE_FILE.exec(filled);
    const variable = /([A-Za-z_]\w*)\s*=\s*$/.exec(code.slice(code.lastIndexOf('\n', m.index) + 1, m.index))?.[1];
    urls.push({ url: drive ? `https://drive.google.com/uc?export=download&id=${drive[1]}` : filled, literal, ...(variable ? { variable } : {}) });
  }
  return urls;
}

/**
 * The setup reading a data file (/data/<file>) instead of the URL written as `literal`. Once no
 * Drive page is left, the helper that turned them into download links is dropped too.
 */
export function withSnapshot(setup: string, literal: string, file: string): string {
  const replaced = setup.split(literal).join(JSON.stringify(`/data/${file}`));
  return /https:\/\/drive\.google\.com\/file\/d\//.test(replaced) ? replaced : replaced.replace(DRIVE_HELPER, '$2');
}

/** A file name for the data at a URL: from the variable (`orders_url` → orders.csv) or the URL's last part. */
export function dataFileName(found: DataUrl, taken: ReadonlySet<string> = new Set()): string {
  const fromVar = found.variable && found.variable !== 'url' ? found.variable.replace(/_(url|link|path)$/i, '') : '';
  const fromUrl = /\/([\w-]+)\.(csv|tsv|json|txt)(?:[?#]|$)/i.exec(found.url)?.[1] ?? '';
  const base = slugify(fromVar || fromUrl) || 'data';
  let name = `${base}.csv`;
  for (let n = 2; taken.has(name); n++) name = `${base}-${n}.csv`;
  return name;
}

/** The code of each task in a notebook with solutions, by task order (for a warmup that has no solutions yet). */
export function notebookSolutions(text: string): string[] | null {
  try {
    return parseCells(readCells(text)).tasks.map((t) => solutionCode(t.code));
  } catch {
    return null;
  }
}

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
    const solution = solutions?.tasks[i] && solutionCode(solutions.tasks[i].code);
    const hint = markdown(raw.hint.join('\n\n'));
    return {
      id,
      title: raw.title.replace(/\s*(<br\s*\/?>|\n)\s*/gi, ' ').trim(),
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
