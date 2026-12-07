import type { CompareOptions } from '../content/sql/compare';
import type { DatasetRef } from '../content/warmups/model';
import type { AnkiPackage } from './ankiCore';
import type { CheckOutcome, DumpReport, PyCheckOutcome, PyCheckSpec, PyRun, RunOutcome, SqlTableInfo, WorkerRequest, WorkerResponse } from './protocol';

// The code runners (ported from DataScienceEscapeRooms): one worker per engine, created on first
// use. A run that takes too long (an endless loop) terminates the worker; the next run starts a
// fresh one and loads the dataset again from the browser's cache.

type Request = WorkerRequest extends infer R ? (R extends { id: number } ? Omit<R, 'id'> : never) : never;

const INIT_TIMEOUT_MS = 60_000;
/** Pyodide and scikit-learn are tens of megabytes on the first visit. */
const PYTHON_INIT_TIMEOUT_MS = 300_000;
export const RUN_TIMEOUT_MS = 15_000;

export class RunTimeout extends Error {}
/** The run was stopped with `stop()`. */
export class RunStopped extends Error {}

class WorkerRunner {
  private worker: Worker | null = null;
  private ready: Promise<void> | null = null;
  private nextId = 1;
  private readonly pending = new Map<number, { resolve: (v: unknown) => void; reject: (e: Error) => void; progress?: (step: string) => void }>();
  /** Packages requested so far; a fresh worker loads them all again. */
  private readonly packages = new Set<string>();
  private initProgress?: (step: string) => void;
  /** Bumped for every new worker: what an old one had loaded is gone. */
  generation = 0;

  constructor(
    private readonly create: () => Worker,
    private readonly initTimeoutMs = INIT_TIMEOUT_MS,
  ) {}

  /** Starts the runtime (and loads newly requested packages); `onProgress` hears what is loading. */
  warmUp(packages: readonly string[] = [], onProgress?: (step: string) => void): Promise<void> {
    const added = packages.filter((p) => !this.packages.has(p));
    added.forEach((p) => this.packages.add(p));
    if (onProgress) this.initProgress = onProgress;
    if (!this.ready || added.length) {
      const ready = this.send({ type: 'init', packages: [...this.packages] }, this.initTimeoutMs, [], (step) => this.initProgress?.(step)).then(() => undefined);
      this.ready = ready;
      ready.catch(() => {
        if (this.ready === ready) this.ready = null;
      });
    }
    return this.ready;
  }

  async request<T>(req: Request, transfer: Transferable[] = [], timeoutMs = RUN_TIMEOUT_MS): Promise<T> {
    await this.warmUp();
    return (await this.send(req, timeoutMs, transfer)) as T;
  }

  /** Terminates the worker: whatever runs is rejected with RunStopped. */
  stop(): void {
    if (this.worker) this.reset(new RunStopped('stopped'));
  }

  private send(req: Request, timeoutMs: number, transfer: Transferable[] = [], progress?: (step: string) => void): Promise<unknown> {
    const worker = (this.worker ??= this.spawn());
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => this.reset(new RunTimeout(`timed out after ${timeoutMs} ms`)), timeoutMs);
      this.pending.set(id, {
        resolve: (v) => {
          clearTimeout(timer);
          resolve(v);
        },
        reject: (e) => {
          clearTimeout(timer);
          reject(e);
        },
        progress,
      });
      worker.postMessage({ ...req, id } as WorkerRequest, transfer);
    });
  }

  private spawn(): Worker {
    this.generation++;
    const worker = this.create();
    worker.onmessage = (e: MessageEvent<WorkerResponse>) => {
      const p = this.pending.get(e.data.id);
      if (!p) return;
      if ('progress' in e.data) return p.progress?.(e.data.progress);
      this.pending.delete(e.data.id);
      if ('crash' in e.data) p.reject(new Error(e.data.crash));
      else p.resolve(e.data.result);
    };
    worker.onerror = (e) => this.reset(new Error(e.message || 'runner crashed'));
    return worker;
  }

  private reset(error: Error): void {
    this.worker?.terminate();
    this.worker = null;
    this.ready = null;
    const pending = [...this.pending.values()];
    this.pending.clear();
    pending.forEach((p) => p.reject(error));
  }
}

const sql = new WorkerRunner(() => new Worker(new URL('./sql.worker.ts', import.meta.url), { type: 'module' }));
const python = new WorkerRunner(() => new Worker(new URL('./python.worker.ts', import.meta.url), { type: 'module' }), PYTHON_INIT_TIMEOUT_MS);

// ---- Datasets: downloaded once, kept in the Cache Storage by version ----

const CACHE = 'ph-datasets';
const urlOf = (ref: DatasetRef) => `${import.meta.env.BASE_URL}content/${ref.file}?v=${ref.version}`;
export type Progress = (loaded: number, total: number | null) => void;

async function download(url: string, onProgress?: Progress): Promise<ArrayBuffer> {
  const response = await fetch(url);
  if (!response.ok || !response.body) throw new Error(`${url}: HTTP ${response.status}`);
  const total = Number(response.headers.get('Content-Length')) || null;
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let loaded = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    loaded += value.length;
    onProgress?.(loaded, total);
  }
  const bytes = new Uint8Array(loaded);
  let offset = 0;
  for (const c of chunks) {
    bytes.set(c, offset);
    offset += c.length;
  }
  return bytes.buffer;
}

/** Datasets that aren't published yet (a warmup editor's preview), by URL. */
const unpublished = new Map<string, Uint8Array>();

/** Makes `ref` load these bytes (a .zip of data files) instead of downloading them. */
export function provideDataset(ref: DatasetRef, zip: Uint8Array) {
  unpublished.set(urlOf(ref), zip);
}

/** The dataset's compressed bytes: from the browser's cache, else downloaded (and cached, older versions dropped). */
async function compressed(ref: DatasetRef, onProgress?: Progress): Promise<ArrayBuffer> {
  const url = urlOf(ref);
  const local = unpublished.get(url);
  if (local) return local.slice().buffer;
  const cache = typeof caches === 'undefined' ? undefined : await caches.open(CACHE).catch(() => undefined);
  const hit = await cache?.match(url);
  if (hit) return hit.arrayBuffer();
  const bytes = await download(url, onProgress);
  if (cache) {
    for (const old of await cache.keys()) if (old.url.includes(`/content/${ref.file}?`) && !old.url.endsWith(`?v=${ref.version}`)) await cache.delete(old);
    await cache.put(url, new Response(bytes.slice(0))).catch(() => undefined);
  }
  return bytes;
}

/**
 * Unzips a .gz dataset. Some servers send .gz files with Content-Encoding: gzip, so the browser has
 * already unzipped them: only data that starts with gzip's magic bytes is unzipped here (a .zip
 * of data files starts with "PK" and is unpacked by the worker).
 */
const gunzip = (data: ArrayBuffer) => {
  const head = new Uint8Array(data, 0, Math.min(2, data.byteLength));
  if (head[0] !== 0x1f || head[1] !== 0x8b) return Promise.resolve(data);
  return new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
};

const keyOf = (ref: DatasetRef | null) => (ref ? `${ref.id}@${ref.version}` : null);

/** Hands datasets to one runner's worker, again after it was replaced. */
function datasetLoader(runner: WorkerRunner) {
  let loaded: { generation: number; key: string } | undefined;
  let loading: { key: string; promise: Promise<void> } | undefined;
  /** Makes sure the worker has the dataset (downloading it the first time). */
  return (ref: DatasetRef | null, onProgress?: Progress): Promise<void> => {
    const key = keyOf(ref);
    if (!ref || !key) return Promise.resolve();
    if (loaded?.key === key && loaded.generation === runner.generation) return Promise.resolve();
    if (loading?.key === key) return loading.promise;
    const promise = (async () => {
      const bytes = await gunzip(await compressed(ref, onProgress));
      await runner.request({ type: 'load', dataset: key, bytes, kind: ref.kind } as Request, [bytes], INIT_TIMEOUT_MS);
      loaded = { generation: runner.generation, key };
    })().finally(() => {
      if (loading?.key === key) loading = undefined;
    });
    loading = { key, promise };
    return promise;
  };
}
const ensure = datasetLoader(sql);
const ensurePython = datasetLoader(python);

export const sqlRunner = {
  /** Starts sql.js and the dataset download in the background. */
  prepare: (ref: DatasetRef | null, onProgress?: Progress) => sql.warmUp().then(() => ensure(ref, onProgress)),
  run: async (ref: DatasetRef | null, setup: string, query: string, maxRows = 200, timeoutMs?: number) => {
    await ensure(ref);
    return sql.request<RunOutcome>({ type: 'run', dataset: keyOf(ref), setup, query, maxRows } as Request, [], timeoutMs);
  },
  check: async (ref: DatasetRef | null, setup: string, query: string, solution: string, options: CompareOptions, timeoutMs?: number) => {
    await ensure(ref);
    return sql.request<CheckOutcome>({ type: 'check', dataset: keyOf(ref), setup, query, solution, options } as Request, [], timeoutMs);
  },
  describe: async (ref: DatasetRef | null) => {
    await ensure(ref);
    return sql.request<SqlTableInfo[]>({ type: 'describe', dataset: keyOf(ref) } as Request, [], INIT_TIMEOUT_MS);
  },
  /** Builds a MySQL dump as the site build would (dataset editor); nothing stays in the worker. */
  inspect: (dump: string) => sql.request<DumpReport>({ type: 'inspect', dump }, [], INIT_TIMEOUT_MS),
  /** Builds an Anki package (.apkg) from rendered notes and their media. */
  anki: (pkg: AnkiPackage) => sql.request<Uint8Array>({ type: 'anki', pkg }, [], INIT_TIMEOUT_MS),
};

export const pythonRunner = {
  /** Changes whenever the worker was replaced (after Stop or a timeout): the namespace is gone. */
  get generation() {
    return python.generation;
  },
  /** Starts Pyodide with the packages and loads the dataset; `onProgress` hears "python", package names, then the download. */
  prepare: async (packages: readonly string[], ref: DatasetRef | null, onProgress?: (step: string) => void, onDownload?: Progress) => {
    await python.warmUp(packages, onProgress);
    await ensurePython(ref, onDownload);
  },
  /** A fresh notebook namespace with the setup run in it. */
  restart: (setup: string, timeoutMs?: number) => python.request<PyRun>({ type: 'py-restart', setup }, [], timeoutMs),
  run: (code: string, name: string, setup?: string, timeoutMs?: number) => python.request<PyRun>({ type: 'py-run', code, name, setup }, [], timeoutMs),
  check: (code: string, name: string, spec: PyCheckSpec, setup?: string, timeoutMs?: number) => python.request<PyCheckOutcome>({ type: 'py-check', code, name, setup, spec }, [], timeoutMs),
  stop: () => python.stop(),
};

export type { AnkiNote, AnkiPackage } from './ankiCore';
export type { CheckOutcome, DumpReport, PyCheckOutcome, PyCheckSpec, PyRun, RunOutcome, SqlTableInfo };
