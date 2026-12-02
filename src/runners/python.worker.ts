/// <reference lib="webworker" />
import { unzipSync } from 'fflate';
import { loadPyodide, version, type PyodideAPI } from 'pyodide';
import type { WorkerRequest, WorkerResponse } from './protocol';
import { checkPython, restartPython, runPython, startPython, writeDataFiles } from './pythonCore';

// Python (Pyodide) in a worker. The runtime and its packages come from the jsDelivr CDN for the
// exact version of the npm package, so the browser caches them across visits and sites.

const indexURL = `https://cdn.jsdelivr.net/pyodide/v${version}/full/`;
let pyodide: Promise<PyodideAPI> | null = null;
const getPyodide = () => (pyodide ??= loadPyodide({ indexURL }));
let started = false;
const loaded = new Set<string>();

async function handle(req: WorkerRequest, progress: (step: string) => void): Promise<unknown> {
  if (req.type === 'init') {
    progress('python');
    const py = await getPyodide();
    const added = (req.packages ?? []).filter((p) => !loaded.has(p));
    if (!started || added.length) await startPython(py, added, { onPackage: progress });
    started = true;
    added.forEach((p) => loaded.add(p));
    return true;
  }
  const py = await getPyodide();
  if (req.type === 'load') {
    const bytes = new Uint8Array(req.bytes);
    writeDataFiles(py, req.kind === 'files' ? unzipSync(bytes) : { [`${req.dataset.split('@')[0]}.sqlite`]: bytes });
    return true;
  }
  if (req.type === 'py-restart') return restartPython(py, req.setup);
  if (req.type === 'py-run') return runPython(py, req.code, req.name, req.setup);
  if (req.type === 'py-check') return checkPython(py, req.code, req.name, req.spec, req.setup);
  throw new Error(`the Python worker can't handle ${req.type}`);
}

self.onmessage = async (e: MessageEvent<WorkerRequest>) => {
  const req = e.data;
  let res: WorkerResponse;
  try {
    res = { id: req.id, result: await handle(req, (step) => self.postMessage({ id: req.id, progress: step } satisfies WorkerResponse)) };
  } catch (err) {
    res = { id: req.id, crash: err instanceof Error ? err.message : String(err) };
  }
  self.postMessage(res);
};
