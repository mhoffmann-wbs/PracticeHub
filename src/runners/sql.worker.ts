/// <reference lib="webworker" />
import initSqlJs, { type SqlJsStatic } from 'sql.js';
import wasmUrl from 'sql.js/dist/sql-wasm.wasm?url';
import { buildAnkiPackage } from './ankiCore';
import type { WorkerRequest, WorkerResponse } from './protocol';
import { checkSql, describeDatabase, inspectDump, runSql } from './sqlCore';

// SQLite (sql.js) in a worker, so a long query never freezes the page. Datasets stay here once
// loaded; every run opens a fresh copy of one.

let sql: Promise<SqlJsStatic> | null = null;
const getSql = () => (sql ??= initSqlJs({ locateFile: () => wasmUrl, useOldExtensionFunctions: false } as Parameters<typeof initSqlJs>[0]));
const datasets = new Map<string, Uint8Array>();

const base = (dataset: string | null) => {
  if (dataset === null) return null;
  const bytes = datasets.get(dataset);
  if (!bytes) throw new Error(`dataset ${dataset} not loaded`);
  return bytes;
};

self.onmessage = async (e: MessageEvent<WorkerRequest>) => {
  const req = e.data;
  let res: WorkerResponse;
  try {
    if (req.type === 'init') res = { id: req.id, result: (await getSql(), true) };
    else if (req.type === 'load') {
      datasets.clear();
      datasets.set(req.dataset, new Uint8Array(req.bytes));
      res = { id: req.id, result: true };
    } else if (req.type === 'run') res = { id: req.id, result: runSql(await getSql(), base(req.dataset), req.setup, req.query, req.maxRows) };
    else if (req.type === 'check') res = { id: req.id, result: checkSql(await getSql(), base(req.dataset), req.setup, req.query, req.solution, req.options) };
    else if (req.type === 'describe') res = { id: req.id, result: describeDatabase(await getSql(), base(req.dataset)) };
    else if (req.type === 'inspect') res = { id: req.id, result: inspectDump(await getSql(), req.dump) };
    else if (req.type === 'anki') res = { id: req.id, result: buildAnkiPackage(await getSql(), req.pkg) };
    else res = { id: req.id, crash: `the SQL worker can't handle ${req.type}` };
  } catch (err) {
    res = { id: req.id, crash: err instanceof Error ? err.message : String(err) };
  }
  self.postMessage(res);
};
