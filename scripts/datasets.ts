import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { gzipSync } from 'node:zlib';
import { strToU8, zipSync } from 'fflate';
import initSqlJs from 'sql.js';
import type { SourceFile } from '../src/content/contentType.ts';
import { parseDatasets } from '../src/content/datasets.ts';
import type { Issue } from '../src/content/issues.ts';
import { convertMySqlDump } from '../src/content/sql/mysql.ts';
import { buildDatabase } from '../src/runners/sqlCore.ts';

// Datasets for the site: each dataset's MySQL dump converted to SQLite and gzipped
// (datasets/<id>.sqlite.gz), or its data files zipped (datasets/<id>.zip). Used by the Vite
// plugin, `npm run content:check` and the tests.

export interface DatasetAssets {
  /** Output files by path relative to the published content/ folder. */
  outputs: Map<string, Uint8Array>;
  issues: Issue[];
}

let sqlJs: ReturnType<typeof initSqlJs> | undefined;
/** sql.js with its WebAssembly passed in directly, so it also loads under jsdom (tests). */
export const loadSqlJs = () =>
  (sqlJs ??= initSqlJs({
    wasmBinary: new Uint8Array(readFileSync(createRequire(import.meta.url).resolve('sql.js/dist/sql-wasm.wasm'))).buffer,
    useOldExtensionFunctions: false,
  } as Parameters<typeof initSqlJs>[0]));

/** Size above which a dataset gets a warning (students download it). */
const WARN_BYTES = 20_000_000;

const cache = new Map<string, Uint8Array>();

/** Builds every dataset; unchanged ones (same version) come from memory. */
export async function buildDatasetAssets(files: readonly SourceFile[]): Promise<DatasetAssets> {
  const issues: Issue[] = [];
  const outputs = new Map<string, Uint8Array>();
  for (const dataset of parseDatasets(files, [])) {
    const [, d] = dataset;
    const text = (path: string) => files.find((f) => f.path === path)!.text;
    let packed = cache.get(d.version);
    if (!packed) {
      let ok = true;
      if (d.kind === 'files') {
        // A fixed date keeps the zip identical from build to build. Uint8Array.from: under jsdom
        // (tests) TextEncoder's arrays fail fflate's instanceof check and would zip as folders.
        const entries = d.sources.map((path) => [path.split('/').pop()!, Uint8Array.from(strToU8(text(path)))]);
        packed = zipSync(Object.fromEntries(entries), { level: 9, mtime: new Date('2020-01-01T00:00:00Z') });
      } else {
        const dumpPath = d.sources[0]!;
        const dump = convertMySqlDump(text(dumpPath));
        const { bytes, errors } = buildDatabase(await loadSqlJs(), dump.statements);
        for (const e of errors) issues.push({ severity: 'error', file: dumpPath, message: `${e.error} in: ${e.statement}` });
        for (const name of dump.dropped) issues.push({ severity: 'warning', file: dumpPath, message: `${name} left out: SQLite has no stored routines` });
        packed = gzipSync(bytes, { level: 9 });
        ok = !errors.length;
      }
      if (packed.length > WARN_BYTES) issues.push({ severity: 'warning', file: d.sources[0]!, message: `${(packed.length / 1e6).toFixed(1)} MB compressed: students download all of it` });
      if (ok) cache.set(d.version, packed);
    }
    outputs.set(d.file, packed);
  }
  return { outputs, issues };
}
