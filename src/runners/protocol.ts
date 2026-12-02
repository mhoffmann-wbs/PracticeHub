import type { CompareOptions } from '../content/sql/compare';
import type { CheckOutcome, RunOutcome, SqlTableInfo } from './sqlCore';

// Messages between the app and the SQL worker. `dataset` names bytes loaded with `load`
// ("<id>@<version>"), or null for an empty database.

export type WorkerRequest =
  | { id: number; type: 'init' }
  | { id: number; type: 'load'; dataset: string; bytes: ArrayBuffer }
  | { id: number; type: 'run'; dataset: string | null; setup: string; query: string; maxRows: number }
  | { id: number; type: 'check'; dataset: string | null; setup: string; query: string; solution: string; options: CompareOptions }
  | { id: number; type: 'describe'; dataset: string | null };

export type WorkerResponse = { id: number; result: unknown } | { id: number; crash: string };

export type { CheckOutcome, RunOutcome, SqlTableInfo };
