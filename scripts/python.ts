import { loadPyodide, type PyodideAPI } from 'pyodide';
import { checkPython, restartPython, runPython, startPython, writeDataFiles, type PythonEngine } from '../src/runners/pythonCore.ts';

// Pyodide under Node for the tests: the same harness as the browser's worker. Packages are
// downloaded from the CDN once and cached in node_modules/.cache/pyodide/.

const PACKAGE_DIR = `${process.cwd()}/node_modules/.cache/pyodide`;

let shared: Promise<PyodideAPI> | undefined;
const loaded = new Set<string>();

/** One Pyodide for all tests in a file, with the packages loaded (more can be added later). */
export async function nodePython(packages: readonly string[] = []): Promise<PyodideAPI> {
  const first = !shared;
  const py = await (shared ??= loadPyodide({ packageCacheDir: PACKAGE_DIR }));
  const added = packages.filter((p) => !loaded.has(p));
  // No pyodide-http: Node has no XMLHttpRequest, and tests read no URLs.
  if (first || added.length) await startPython(py, added, { patchHttp: false });
  added.forEach((p) => loaded.add(p));
  return py;
}

export { writeDataFiles };

/** The runner interface of the app, on a Node Pyodide. */
export const nodeEngine = (py: PyodideAPI): PythonEngine => ({
  restart: async (setup) => restartPython(py, setup),
  run: async (code, name, setup) => runPython(py, code, name, setup),
  check: async (code, name, spec, setup) => checkPython(py, code, name, spec, setup),
});
