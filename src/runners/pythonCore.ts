import type { PyodideAPI } from 'pyodide';
import type { Warmup, WarmupTask } from '../content/warmups/model.ts';

// Python warmups (docs/plan/11-warmups-python.md), shared by the worker and Node tests: type
// imports only, explicit .ts extensions. One interpreter holds the student's notebook-like
// namespace (tasks run in it in order) and a reference namespace where the solutions run, so
// "Check" can compare a variable or the printed output with the solution's.

/** A cell of a table: what pandas values become. */
export type PyCell = string | number | null;

/** The value of a run's last expression, as Jupyter would show it. */
export type PyValue = { kind: 'text'; text: string } | { kind: 'table'; columns: string[]; rows: PyCell[][]; rowCount: number; columnCount: number };

export interface PyRun {
  ok: boolean;
  /** stdout and stderr, interleaved. */
  output: string;
  /** The traceback, from the first line of the student's code on. */
  error?: string;
  value?: PyValue;
  /** matplotlib figures drawn by the run, as base64 PNG. */
  figures: string[];
  ms: number;
}

export type PyVerdict =
  | { ok: true }
  | { ok: false; reason: 'missing'; name: string }
  | { ok: false; reason: 'type'; name: string; expected: string; actual: string }
  | { ok: false; reason: 'shape'; name: string; expected: string; actual: string }
  | { ok: false; reason: 'value'; name: string; detail: string }
  | { ok: false; reason: 'output'; line: number; expected: string; actual: string }
  | { ok: false; reason: 'assert'; detail: string }
  | { ok: false; reason: 'checkError'; detail: string };

/** A check request; `reference` is the code that leads to the solution's state (setup, earlier solutions, this one). */
export type PyCheckSpec =
  | { kind: 'output' | 'variable'; variable?: string; tolerance?: number; reference: { name: string; code: string }[] }
  | { kind: 'assert'; code: string };

export interface PyCheckOutcome {
  run: PyRun;
  verdict?: PyVerdict;
  /** The reference solution failed (a broken warmup). */
  solutionError?: string;
}

const HARNESS = String.raw`
import ast, base64, contextlib, io, linecache, math, numbers, os, random, sys, time, traceback, warnings

os.environ.setdefault("MPLBACKEND", "Agg")
# plt.show() has nothing to show under Agg; figures are collected after every run instead.
warnings.filterwarnings("ignore", message=".*non-interactive.*")
# threadpoolctl (scikit-learn) calls a JsProxy method Pyodide has deprecated.
warnings.filterwarnings("ignore", message="JsProxy.as_object_map", category=RuntimeWarning)

MAX_OUTPUT = 20000
MAX_ROWS = 50
MAX_COLUMNS = 40
MAX_FIGURES = 8


class _Output(io.TextIOBase):
    def __init__(self):
        self.parts, self.size, self.truncated = [], 0, False

    def writable(self):
        return True

    def write(self, s):
        room = MAX_OUTPUT - self.size
        if len(s) > room:
            self.truncated = True
            s = s[:max(room, 0)]
        self.parts.append(s)
        self.size += len(s)
        return len(s)

    def text(self):
        return "".join(self.parts) + ("\n… (output truncated)" if self.truncated else "")


def _input(prompt=""):
    raise RuntimeError("input() is not available here: put your values in variables instead.")


def _namespace():
    return {"__name__": "__main__", "input": _input}


def _error(e):
    if isinstance(e, SyntaxError):
        return "".join(traceback.format_exception_only(type(e), e)).rstrip()
    # Skip this file's frames: the traceback starts at the student's code ("<task 2>").
    tb = e.__traceback__
    while tb is not None and not tb.tb_frame.f_code.co_filename.startswith("<"):
        tb = tb.tb_next
    return "".join(traceback.format_exception(type(e), e, tb)).rstrip()


def _cell(v):
    if v is None:
        return None
    if isinstance(v, bool) or type(v).__name__ == "bool_":
        return str(bool(v))
    if isinstance(v, numbers.Integral):
        return int(v)
    if isinstance(v, numbers.Real):
        f = float(v)
        return None if math.isnan(f) else (f if math.isfinite(f) else str(f))
    s = str(v)
    return None if s in ("nan", "NaT", "<NA>") else s


def _display(value):
    if value is None:
        return None
    module = type(value).__module__ or ""
    if module.startswith(("matplotlib", "seaborn")):
        return None  # the figure is shown instead
    pd = sys.modules.get("pandas")
    if pd is not None and isinstance(value, pd.Series):
        value = value.to_frame()
    if pd is not None and isinstance(value, pd.DataFrame):
        head = value.iloc[:MAX_ROWS, :MAX_COLUMNS]
        names = ["" if n is None else str(n) for n in head.index.names]
        rows = []
        for idx, row in zip(head.index, head.itertuples(index=False, name=None)):
            keys = idx if isinstance(idx, tuple) else (idx,)
            rows.append([_cell(k) for k in keys] + [_cell(v) for v in row])
        return {"kind": "table", "columns": names + [str(c) for c in head.columns], "rows": rows,
                "rowCount": int(value.shape[0]), "columnCount": int(value.shape[1])}
    text = repr(value)
    return {"kind": "text", "text": text if len(text) <= MAX_OUTPUT else text[:MAX_OUTPUT] + "…"}


def _figures(keep=True):
    plt = sys.modules.get("matplotlib.pyplot")
    if plt is None:
        return []
    out = []
    if keep:
        for num in plt.get_fignums()[:MAX_FIGURES]:
            buf = io.BytesIO()
            with warnings.catch_warnings():
                warnings.simplefilter("ignore")  # Matplotlib warns about its own float sizes under Pyodide
                plt.figure(num).savefig(buf, format="png", dpi=96, bbox_inches="tight")
            out.append(base64.b64encode(buf.getvalue()).decode("ascii"))
    plt.close("all")
    return out


def _exec(ns, code, name, figures=True):
    """Runs code like a notebook cell: the last expression's value is shown."""
    filename = "<" + name + ">"
    out = _Output()
    started = time.perf_counter()
    result = {"ok": True}
    with contextlib.redirect_stdout(out), contextlib.redirect_stderr(out):
        try:
            linecache.cache[filename] = (len(code), None, code.splitlines(True), filename)
            tree = ast.parse(code, filename)
            last = None
            if tree.body and isinstance(tree.body[-1], ast.Expr) and not code.rstrip().endswith(";"):
                last = ast.Expression(tree.body.pop().value)
            exec(compile(tree, filename, "exec"), ns)
            if last is not None:
                shown = _display(eval(compile(last, filename, "eval"), ns))
                if shown is not None:
                    result["value"] = shown
        except BaseException as e:  # noqa: BLE001 - SystemExit and KeyboardInterrupt too
            result = {"ok": False, "error": _error(e)}
    result["output"] = out.text()
    result["figures"] = _figures(figures)
    result["ms"] = round((time.perf_counter() - started) * 1000)
    return result


# ---- Comparing a student's variable with the solution's ----

def _kind(v):
    pd, np = sys.modules.get("pandas"), sys.modules.get("numpy")
    if pd is not None and isinstance(v, pd.DataFrame):
        return "frame"
    if pd is not None and isinstance(v, (pd.Series, pd.Index)):
        return "series"
    if np is not None and isinstance(v, np.ndarray):
        return "array"
    if isinstance(v, (list, tuple)):
        return "list"
    if isinstance(v, bool) or type(v).__name__ == "bool_":
        return "bool"
    if isinstance(v, numbers.Number):
        return "number"
    if isinstance(v, dict):
        return "dict"
    return "other"


def _short(v):
    # numpy scalars as plain values: 2.06, not np.float64(2.06)
    if type(v).__module__ == "numpy" and getattr(v, "ndim", None) == 0:
        v = v.item()
    s = repr(v)
    return s if len(s) <= 200 else s[:200] + "…"


def _close(a, b, tol):
    try:
        if isinstance(a, numbers.Number) and isinstance(b, numbers.Number) and not isinstance(a, bool) and not isinstance(b, bool):
            fa, fb = float(a), float(b)
            return (math.isnan(fa) and math.isnan(fb)) or math.isclose(fa, fb, rel_tol=1e-6, abs_tol=tol)
        same = a == b
        return bool(same) if isinstance(same, bool) or type(same).__name__ == "bool_" else _short(a) == _short(b)
    except Exception:  # noqa: BLE001
        return _short(a) == _short(b)


def _compare_values(expected, actual, tol):
    """None when equal, else a description of the first difference."""
    import numpy as np
    e, a = np.asarray(expected, dtype=object), np.asarray(actual, dtype=object)
    if e.shape != a.shape:
        return ("shape", str(e.shape), str(a.shape))
    for pos in np.ndindex(e.shape):
        if not _close(e[pos], a[pos], tol):
            where = ", ".join(str(p) for p in pos) or "value"
            return ("value", "at [" + where + "]: expected " + _short(e[pos]) + ", got " + _short(a[pos]))
    return None


def _compare(expected, actual, name, tol):
    ke, ka = _kind(expected), _kind(actual)
    data = ("frame", "series", "array", "list")
    if ke in data and ka in data:
        pd = sys.modules.get("pandas")
        if ke == ka == "frame" or (ke == ka == "series" and isinstance(expected, pd.Series) and isinstance(actual, pd.Series)):
            if expected.shape != actual.shape:
                return {"reason": "shape", "name": name, "expected": str(expected.shape), "actual": str(actual.shape)}
            check = pd.testing.assert_frame_equal if ke == "frame" else pd.testing.assert_series_equal
            try:
                check(expected, actual, check_dtype=False, check_exact=False, check_names=False, rtol=1e-6, atol=tol)
            except AssertionError as err:
                lines = [l for l in str(err).splitlines() if l.strip()]
                return {"reason": "value", "name": name, "detail": "\n".join(lines[:8])}
            return None
        diff = _compare_values(expected.values if ke == "frame" else expected, actual.values if ka == "frame" else actual, tol)
        if diff is None:
            return None
        if diff[0] == "shape":
            return {"reason": "shape", "name": name, "expected": diff[1], "actual": diff[2]}
        return {"reason": "value", "name": name, "detail": diff[1]}
    if ke == "dict" and ka == "dict":
        if set(expected) != set(actual):
            return {"reason": "value", "name": name, "detail": "keys: expected " + _short(sorted(map(str, expected))) + ", got " + _short(sorted(map(str, actual)))}
        for k in expected:
            diff = _compare(expected[k], actual[k], name + "[" + repr(k) + "]", tol)
            if diff:
                return diff
        return None
    if ke != ka and not (ke == "number" and ka == "number"):
        return {"reason": "type", "name": name, "expected": type(expected).__name__, "actual": type(actual).__name__}
    if not _close(expected, actual, tol):
        return {"reason": "value", "name": name, "detail": "expected " + _short(expected) + ", got " + _short(actual)}
    return None


def _compare_output(expected, actual):
    norm = lambda s: [l.rstrip() for l in s.rstrip().splitlines()]
    e, a = norm(expected), norm(actual)
    if e == a:
        return None
    i = next((i for i, (x, y) in enumerate(zip(e, a)) if x != y), min(len(e), len(a)))
    return {"reason": "output", "line": i + 1, "expected": e[i] if i < len(e) else "", "actual": a[i] if i < len(a) else ""}


# ---- The session ----

class _Rng:
    """Keeps the reference runs from moving the student's random numbers on (and the other way round)."""
    def __enter__(self):
        np = sys.modules.get("numpy")
        self.state = (random.getstate(), np.random.get_state() if np is not None else None)

    def __exit__(self, *exc):
        random.setstate(self.state[0])
        np = sys.modules.get("numpy")
        if np is not None and self.state[1] is not None:
            np.random.set_state(self.state[1])


class Session:
    def __init__(self):
        self.ns = _namespace()
        self.ref, self.ref_steps, self.ref_outputs = None, [], []

    def restart(self, setup):
        self.ns = _namespace()
        self.ref, self.ref_steps, self.ref_outputs = None, [], []
        return _exec(self.ns, setup, "setup") if setup else {"ok": True, "output": "", "figures": [], "ms": 0}

    def run(self, code, name):
        return _exec(self.ns, code, name)

    def _reference(self, steps):
        """Brings the reference namespace to the state after steps; None, or the failing step's error."""
        codes = [s["code"] for s in steps]
        if self.ref is None or self.ref_steps != codes[:len(self.ref_steps)]:
            self.ref, self.ref_steps, self.ref_outputs = _namespace(), [], []
        with _Rng():
            for step in steps[len(self.ref_steps):]:
                r = _exec(self.ref, step["code"], step["name"], figures=False)
                if not r["ok"]:
                    self.ref = None
                    return r["error"]
                self.ref_steps.append(step["code"])
                self.ref_outputs.append(r["output"])
        return None

    def check(self, code, name, spec):
        run = _exec(self.ns, code, name)
        if not run["ok"]:
            return {"run": run}
        if spec["kind"] == "assert":
            out = _Output()
            # A copy, so the asserts can't change the student's variables.
            scope = dict(self.ns)
            with contextlib.redirect_stdout(out), contextlib.redirect_stderr(out):
                try:
                    exec(compile(spec["code"], "<check>", "exec"), scope)
                except AssertionError as e:
                    return {"run": run, "verdict": {"ok": False, "reason": "assert", "detail": str(e)}}
                except Exception as e:  # noqa: BLE001
                    return {"run": run, "verdict": {"ok": False, "reason": "checkError", "detail": type(e).__name__ + ": " + str(e)}}
                finally:
                    _figures(False)
            return {"run": run, "verdict": {"ok": True}}
        broken = self._reference(spec["reference"])
        if broken:
            return {"run": run, "solutionError": broken}
        tol = spec.get("tolerance") or 1e-9
        if spec["kind"] == "output":
            diff = _compare_output(self.ref_outputs[-1], run["output"])
        else:
            var = spec["variable"]
            if var not in self.ns:
                diff = {"reason": "missing", "name": var}
            elif var not in self.ref:
                return {"run": run, "solutionError": "the solution has no variable " + var}
            else:
                diff = _compare(self.ref[var], self.ns[var], var, tol)
        return {"run": run, "verdict": {"ok": True} if diff is None else dict(ok=False, **diff)}


_session = Session()


def handle(request):
    import json
    r = json.loads(request)
    if r["type"] == "restart":
        result = _session.restart(r["setup"])
    elif r["type"] == "run":
        result = _session.run(r["code"], r["name"])
    else:
        result = _session.check(r["code"], r["name"], r["spec"])
    return json.dumps(result)
`;

/** Packages every Python session gets: URL reads (pyodide-http) need it in the browser. */
const BASE_PACKAGES = ['pyodide-http'];

/** Modules imported once after loading a package, so the first run doesn't pay for it. */
const PRELOAD: Record<string, string[]> = {
  'scikit-learn': ['sklearn.cluster', 'sklearn.preprocessing', 'sklearn.metrics', 'sklearn.model_selection', 'sklearn.linear_model'],
  matplotlib: ['matplotlib.pyplot'],
  seaborn: ['seaborn'],
  pandas: ['pandas'],
  numpy: ['numpy'],
};

/**
 * Loads `packages` and starts the harness. Packages in Pyodide's lockfile come from its CDN
 * (or the cache); others are installed from PyPI with micropip. `onPackage` names each one as
 * it starts loading.
 */
export async function startPython(py: PyodideAPI, packages: readonly string[], { patchHttp = true, onPackage }: { patchHttp?: boolean; onPackage?: (name: string) => void } = {}): Promise<void> {
  const known = py.lockfile.packages;
  const wanted = [...new Set([...(patchHttp ? BASE_PACKAGES : []), ...packages])];
  for (const name of wanted.filter((p) => known[p])) {
    onPackage?.(name);
    await py.loadPackage(name, { messageCallback: () => {} });
  }
  const fromPyPI = wanted.filter((p) => !known[p]);
  if (fromPyPI.length) {
    onPackage?.(fromPyPI.join(', '));
    await py.loadPackage('micropip', { messageCallback: () => {} });
    await py.pyimport('micropip').install(fromPyPI);
  }
  py.runPython(HARNESS, { filename: 'practicehub.py' } as Parameters<PyodideAPI['runPython']>[1]);
  if (patchHttp) py.runPython('import pyodide_http\npyodide_http.patch_all()');
  for (const name of packages) for (const mod of PRELOAD[name] ?? []) py.runPython(`import ${mod}`);
}

/** Writes data files where the warmup's code reads them (/data/<name>). */
export function writeDataFiles(py: PyodideAPI, files: Record<string, Uint8Array>): void {
  py.FS.mkdirTree('/data');
  for (const [name, bytes] of Object.entries(files)) py.FS.writeFile(`/data/${name}`, bytes);
}

type Request = { type: 'restart'; setup: string } | { type: 'run'; code: string; name: string } | { type: 'check'; code: string; name: string; spec: PyCheckSpec };

function call<T>(py: PyodideAPI, request: Request): T {
  const handle = py.globals.get('handle') as (json: string) => string;
  return JSON.parse(handle(JSON.stringify(request))) as T;
}

/** A fresh notebook namespace with the warmup's setup run in it. */
export const restartPython = (py: PyodideAPI, setup: string) => call<PyRun>(py, { type: 'restart', setup });

/** Runs code in the notebook namespace after the task's own setup; `name` appears in tracebacks ("task 2"). */
export function runPython(py: PyodideAPI, code: string, name: string, setup?: string): PyRun {
  if (setup) {
    const r = call<PyRun>(py, { type: 'run', code: setup, name: `setup ${name}` });
    if (!r.ok) return r;
  }
  return call<PyRun>(py, { type: 'run', code, name });
}

/** Runs the student's code (after the task's setup), then checks it. */
export function checkPython(py: PyodideAPI, code: string, name: string, spec: PyCheckSpec, setup?: string): PyCheckOutcome {
  if (setup) {
    const r = call<PyRun>(py, { type: 'run', code: setup, name: `setup ${name}` });
    if (!r.ok) return { run: r };
  }
  return call<PyCheckOutcome>(py, { type: 'check', code, name, spec });
}

// ---- Checks and solution verification, for the app and Node alike ----

/** What runs in the reference namespace before task `index` is compared: the setup and the solutions up to it. */
export function referenceSteps(setup: string | undefined, tasks: readonly Pick<WarmupTask, 'setup' | 'solution'>[], index: number): { name: string; code: string }[] {
  const steps = setup ? [{ name: 'setup', code: setup }] : [];
  tasks.slice(0, index + 1).forEach((t, i) => {
    if (t.setup) steps.push({ name: `setup task ${i + 1}`, code: t.setup });
    if (t.solution) steps.push({ name: `solution ${i + 1}`, code: t.solution });
  });
  return steps;
}

/** The check request for a task, or null for check=none. */
export function checkSpec(task: Pick<WarmupTask, 'check' | 'variable' | 'tolerance'>, checkCode: string | undefined, reference: () => { name: string; code: string }[]): PyCheckSpec | null {
  if (task.check === 'assert') return { kind: 'assert', code: checkCode ?? '' };
  if (task.check === 'output' || task.check === 'variable') return { kind: task.check, variable: task.variable, tolerance: task.tolerance, reference: reference() };
  return null;
}

export interface PythonEngine {
  restart(setup: string): Promise<PyRun>;
  run(code: string, name: string, setup?: string): Promise<PyRun>;
  check(code: string, name: string, spec: PyCheckSpec, setup?: string): Promise<PyCheckOutcome>;
}

export interface SolutionReport {
  task: string;
  title: string;
  /** Which code: the solution (0) or an alternative (1, 2, …). */
  alternative: number;
  status: 'ok' | 'error' | 'fails';
  message?: string;
}

/**
 * Runs every solution in order in one notebook namespace, as a student would, and checks it
 * with the task's check; each alternative runs in place of its solution after the earlier
 * solutions. Anything that doesn't pass is reported.
 */
export async function verifyPythonSolutions(engine: PythonEngine, warmup: Pick<Warmup, 'setup' | 'tasks'>): Promise<SolutionReport[]> {
  const reports: SolutionReport[] = [];
  const setupFailed = async () => {
    const setup = await engine.restart(warmup.setup ?? '');
    if (!setup.ok) reports.push({ task: '', title: 'Setup', alternative: 0, status: 'error', message: setup.error });
    return !setup.ok;
  };
  const attempt = async (index: number, code: string, alternative: number) => {
    const task = warmup.tasks[index]!;
    const name = `task ${index + 1}`;
    const spec = checkSpec(task, task.checkCode, () => referenceSteps(warmup.setup, warmup.tasks, index));
    const report = { task: task.id, title: task.title, alternative };
    if (!spec) {
      const run = await engine.run(code, name, task.setup);
      reports.push({ ...report, ...(run.ok ? { status: 'ok' } : { status: 'error', message: run.error }) });
      return;
    }
    const outcome = await engine.check(code, name, spec, task.setup);
    if (!outcome.run.ok) reports.push({ ...report, status: 'error', message: outcome.run.error });
    else if (outcome.solutionError) reports.push({ ...report, status: 'error', message: outcome.solutionError });
    else if (!outcome.verdict?.ok) reports.push({ ...report, status: 'fails', message: JSON.stringify(outcome.verdict) });
    else reports.push({ ...report, status: 'ok' });
  };

  if (await setupFailed()) return reports;
  for (const [i, task] of warmup.tasks.entries()) if (task.solution !== undefined) await attempt(i, task.solution, 0);
  for (const [i, task] of warmup.tasks.entries()) {
    for (const [a, alternative] of task.alternatives.entries()) {
      if (await setupFailed()) return reports;
      for (const [j, before] of warmup.tasks.slice(0, i).entries()) if (before.solution !== undefined) await engine.run(before.solution, `task ${j + 1}`, before.setup);
      await attempt(i, alternative, a + 1);
    }
  }
  return reports;
}
