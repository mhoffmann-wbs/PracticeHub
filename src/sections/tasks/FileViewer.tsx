import { useEffect, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { z } from 'zod';
import type { NamedFile } from '../../data/taskFiles';
import { canonicalExtension } from '../../data/taskModel';
import { CodeEditor } from '../../ui/CodeEditor';
import { Markdown } from '../../ui/Markdown';
import styles from './Tasks.module.css';

// Shows a submitted file in the app: code highlighted, notebooks as cells with their outputs,
// CSV as a table, Markdown rendered, images inline, anything else as text.

const MAX_ROWS = 200;
const MAX_CHARS = 200_000;

export function FileViewer({ file }: { file: NamedFile }) {
  const ext = canonicalExtension(file.name);
  const text = useMemo(() => (ext === '.png' || ext === '.jpg' ? '' : new TextDecoder().decode(file.bytes).slice(0, MAX_CHARS)), [file, ext]);
  const label = file.name;
  return (
    <div className={styles.viewer}>
      {ext === '.png' || ext === '.jpg' ? (
        <ImageView file={file} />
      ) : ext === '.py' || ext === '.sql' ? (
        <CodeEditor value={text} language={ext === '.py' ? 'python' : 'sql'} label={label} readOnly />
      ) : ext === '.ipynb' ? (
        <NotebookView text={text} label={label} />
      ) : ext === '.csv' ? (
        <CsvView text={text} />
      ) : ext === '.md' ? (
        <div className={styles.cell}>
          <Markdown source={text} />
        </div>
      ) : (
        <pre>{text}</pre>
      )}
    </div>
  );
}

function ImageView({ file }: { file: NamedFile }) {
  const url = useMemo(() => URL.createObjectURL(new Blob([file.bytes as BlobPart], { type: canonicalExtension(file.name) === '.png' ? 'image/png' : 'image/jpeg' })), [file]);
  useEffect(() => {
    return () => URL.revokeObjectURL(url);
  }, [url]);
  return <img src={url} alt={file.name} />;
}

const source = z.union([z.string(), z.array(z.string())]).transform((s) => (Array.isArray(s) ? s.join('') : s));
const notebookSchema = z.object({
  cells: z.array(
    z.object({
      cell_type: z.string(),
      source: source,
      outputs: z
        .array(
          z.object({
            output_type: z.string(),
            text: source.optional(),
            data: z.record(z.string(), z.unknown()).optional(),
            ename: z.string().optional(),
            evalue: z.string().optional(),
          }),
        )
        .optional(),
    }),
  ),
});

function NotebookView({ text, label }: { text: string; label: string }) {
  const { t } = useTranslation();
  const notebook = useMemo(() => {
    try {
      const parsed = notebookSchema.safeParse(JSON.parse(text));
      return parsed.success ? parsed.data : undefined;
    } catch {
      return undefined;
    }
  }, [text]);
  if (!notebook) return <pre>{text}</pre>;
  return (
    <div aria-label={label}>
      {notebook.cells.map((cell, i) => (
        <div key={i} className={styles.cell}>
          {cell.cell_type === 'markdown' ? (
            <Markdown source={cell.source} />
          ) : (
            <>
              <CodeEditor value={cell.source} language="python" label={t('tasks.cell', { n: i + 1 })} readOnly />
              {(cell.outputs ?? []).map((out, j) => (
                <Output key={j} out={out} />
              ))}
            </>
          )}
        </div>
      ))}
    </div>
  );
}

function Output({ out }: { out: { output_type: string; text?: string; data?: Record<string, unknown>; ename?: string; evalue?: string } }) {
  const png = typeof out.data?.['image/png'] === 'string' ? (out.data['image/png'] as string).replace(/\s/g, '') : undefined;
  const plain = out.text ?? (out.data ? source.safeParse(out.data['text/plain']).data : undefined) ?? (out.ename ? `${out.ename}: ${out.evalue ?? ''}` : undefined);
  return (
    <div className={styles.cellOutput}>
      {png ? <img src={`data:image/png;base64,${png}`} alt="" /> : plain ? <pre>{plain}</pre> : null}
    </div>
  );
}

/** A small CSV reader for the preview: quotes, commas or semicolons, the first rows only. */
export function parseCsvPreview(text: string, maxRows = MAX_ROWS): string[][] {
  const firstLine = text.split('\n', 1)[0] ?? '';
  const sep = (firstLine.match(/;/g)?.length ?? 0) > (firstLine.match(/,/g)?.length ?? 0) ? ';' : ',';
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < text.length && rows.length < maxRows; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === sep) {
      row.push(cell);
      cell = '';
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
    } else cell += c;
  }
  if ((cell || row.length) && rows.length < maxRows) rows.push([...row, cell]);
  return rows;
}

function CsvView({ text }: { text: string }) {
  const { t } = useTranslation();
  const rows = useMemo(() => parseCsvPreview(text), [text]);
  const [head, ...body] = rows;
  if (!head) return <pre>{text}</pre>;
  return (
    <div className={styles.tableWrap}>
      <table className={styles.table}>
        <thead>
          <tr>
            {head.map((h, i) => (
              <th key={i}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {body.map((r, i) => (
            <tr key={i}>
              {r.map((c, j) => (
                <td key={j}>{c}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {rows.length >= MAX_ROWS && <p className={styles.muted}>{t('tasks.firstRows', { count: MAX_ROWS - 1 })}</p>}
    </div>
  );
}
