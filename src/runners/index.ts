import type { CompareOptions } from '../content/sql/compare';
import type { DatasetRef } from '../content/warmups/model';
import type { CheckOutcome, RunOutcome, SqlTableInfo, WorkerRequest, WorkerResponse } from './protocol';

// The code runners (ported from DataScienceEscapeRooms): one worker per engine, created on first
// use. A run that takes too long (an endless recursive query) terminates the worker; the next
// run starts a fresh one and loads the dataset again from the browser's cache.

type Request = WorkerRequest extends infer R ? (R extends { id: number } ? Omit<R, 'id'> : never) : never;

const INIT_TIMEOUT_MS = 60_000;
export const RUN_TIMEOUT_MS = 15_000;

export class RunTimeout extends Error {}

class WorkerRunner {
  private worker: Worker | null = null;
  private ready: Promise<void> | null = null;
  private nextId = 1;
  private readonly pending = new Map<number, { resolve: (v: unknown) => void; reject: (e: Error) => void }>();
  /** Bumped for every new worker: what an old one had loaded is gone. */
  generation = 0;

  constructor(private readonly create: () => Worker) {}

  warmUp(): Promise<void> {
    if (!this.ready) {
      const ready = this.send({ type: 'init' } as Request, INIT_TIMEOUT_MS).then(() => undefined);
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

  private send(req: Request, timeoutMs: number, transfer: Transferable[] = []): Promise<unknown> {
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

/** The dataset's compressed bytes: from the browser's cache, else downloaded (and cached, older versions dropped). */
async function compressed(ref: DatasetRef, onProgress?: Progress): Promise<ArrayBuffer> {
  const url = urlOf(ref);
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
 * Unzips the dataset. Some servers send .gz files with Content-Encoding: gzip, so the browser has
 * already unzipped them: only data that starts with gzip's magic bytes is unzipped here.
 */
const gunzip = (data: ArrayBuffer) => {
  const head = new Uint8Array(data, 0, Math.min(2, data.byteLength));
  if (head[0] !== 0x1f || head[1] !== 0x8b) return Promise.resolve(data);
  return new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
};

const keyOf = (ref: DatasetRef | null) => (ref ? `${ref.id}@${ref.version}` : null);
let loaded: { generation: number; key: string } | undefined;
let loading: { key: string; promise: Promise<void> } | undefined;

/** Makes sure the worker has the dataset (downloading it the first time). */
function ensure(ref: DatasetRef | null, onProgress?: Progress): Promise<void> {
  const key = keyOf(ref);
  if (!ref || !key) return Promise.resolve();
  if (loaded?.key === key && loaded.generation === sql.generation) return Promise.resolve();
  if (loading?.key === key) return loading.promise;
  const promise = (async () => {
    const bytes = await gunzip(await compressed(ref, onProgress));
    await sql.request({ type: 'load', dataset: key, bytes } as Request, [bytes], INIT_TIMEOUT_MS);
    loaded = { generation: sql.generation, key };
  })().finally(() => {
    if (loading?.key === key) loading = undefined;
  });
  loading = { key, promise };
  return promise;
}

export const sqlRunner = {
  /** Starts sql.js and the dataset download in the background. */
  prepare: (ref: DatasetRef | null, onProgress?: Progress) => sql.warmUp().then(() => ensure(ref, onProgress)),
  run: async (ref: DatasetRef | null, setup: string, query: string, maxRows = 200) => {
    await ensure(ref);
    return sql.request<RunOutcome>({ type: 'run', dataset: keyOf(ref), setup, query, maxRows } as Request);
  },
  check: async (ref: DatasetRef | null, setup: string, query: string, solution: string, options: CompareOptions) => {
    await ensure(ref);
    return sql.request<CheckOutcome>({ type: 'check', dataset: keyOf(ref), setup, query, solution, options } as Request);
  },
  describe: async (ref: DatasetRef | null) => {
    await ensure(ref);
    return sql.request<SqlTableInfo[]>({ type: 'describe', dataset: keyOf(ref) } as Request, [], INIT_TIMEOUT_MS);
  },
};

export type { CheckOutcome, RunOutcome, SqlTableInfo };
