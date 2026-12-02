import { useTranslation } from 'react-i18next';
import type { Cell } from '../../content/sql/compare';
import styles from './Warmups.module.css';

const show = (cell: Cell) => (cell === null ? <span className={styles.null}>NULL</span> : cell instanceof Uint8Array ? '[blob]' : String(cell));

/** A query result: the first rows, with how many there are in all (unless `bare`, for samples). */
export function ResultTable({ columns, rows, rowCount, ms, label, bare }: { columns: string[]; rows: Cell[][]; rowCount?: number; ms?: number; label: string; bare?: boolean }) {
  const { t } = useTranslation();
  const total = rowCount ?? rows.length;
  return (
    <div className={styles.result}>
      {!bare && (
        <p className={styles.muted}>
          {total > rows.length ? t('warmup.rowsShown', { count: total, shown: rows.length }) : t('warmup.rows', { count: total })}
          {ms !== undefined && ` · ${t('warmup.ms', { ms })}`}
        </p>
      )}
      {columns.length > 0 && (
        <div className={styles.tableScroll} tabIndex={0} role="region" aria-label={label}>
          <table className={styles.table}>
            <thead>
              <tr>
                {columns.map((c, i) => (
                  <th key={i} scope="col">
                    {c}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, r) => (
                <tr key={r}>
                  {row.map((cell, c) => (
                    <td key={c} data-number={typeof cell === 'number' || undefined}>
                      {show(cell)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
