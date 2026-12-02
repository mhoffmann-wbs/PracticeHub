import type { CompareOptions } from '../content/sql/compare';
import type { AnkiPackage } from './ankiCore';
import type { PyCheckOutcome, PyCheckSpec, PyRun } from './pythonCore';
import type { CheckOutcome, DumpReport, RunOutcome, SqlTableInfo } from './sqlCore';

// Messages between the app and the workers. For SQL, `dataset` names bytes loaded with `load`
// ("<id>@<version>"), or null for an empty database. A worker may send `progress` messages
// for a request before its result.

export type WorkerRequest =
  | { id: number; type: 'init'; packages?: string[] }
  | { id: number; type: 'load'; dataset: string; bytes: ArrayBuffer; kind?: 'sqlite' | 'files' }
  | { id: number; type: 'run'; dataset: string | null; setup: string; query: string; maxRows: number }
  | { id: number; type: 'check'; dataset: string | null; setup: string; query: string; solution: string; options: CompareOptions }
  | { id: number; type: 'describe'; dataset: string | null }
  | { id: number; type: 'inspect'; dump: string }
  | { id: number; type: 'anki'; pkg: AnkiPackage }
  | { id: number; type: 'py-restart'; setup: string }
  | { id: number; type: 'py-run'; code: string; name: string; setup?: string }
  | { id: number; type: 'py-check'; code: string; name: string; setup?: string; spec: PyCheckSpec };

export type WorkerResponse = { id: number; result: unknown } | { id: number; crash: string } | { id: number; progress: string };

export type { CheckOutcome, DumpReport, PyCheckOutcome, PyCheckSpec, PyRun, RunOutcome, SqlTableInfo };
