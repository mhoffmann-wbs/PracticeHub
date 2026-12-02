import { RefreshCw } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useContentTypes } from '../../../app/SectionsContext';
import { useVocabulary } from '../../../catalog/useCatalog';
import type { Catalog } from '../../../content/schema';
import type { BatchStudents } from '../../../data/dashboard';
import type { CsvCell } from '../../../lib/csv';
import { Button } from '../../../ui/Button';
import { Card } from '../../../ui/Card';
import { CsvExport } from '../../../ui/CsvExport';
import { Checkbox, Field, Input, Select } from '../../../ui/Field';
import { formatDuration, formatRelative } from '../../../ui/format';
import { cellOf, filterColumns, inactiveStudents, itemTotals, scorePercent, sortRows, studentTotals, type Column, type Filters, type SortBy, type StudentRow } from './model';
import styles from './Dashboard.module.css';
import { PersonName } from '../../../ui/PersonName';

// The batch overview: students × items, coloured by completion, with totals both ways.

/** Five steps of one hue (the accent) for 0–100 %; the number is always printed in the cell. */
export const level = (percent: number) => (percent >= 100 ? 4 : percent >= 75 ? 3 : percent >= 50 ? 2 : percent >= 25 ? 1 : 0);

const toDate = (value: string) => (value ? new Date(`${value}T00:00:00`) : undefined);

export function Overview({ catalog, batchId, columns, data, reload }: { catalog: Catalog; batchId: string; columns: Column[]; data: BatchStudents; reload: () => void }) {
  const { t, i18n } = useTranslation();
  const vocab = useVocabulary(catalog);
  const contentTypes = useContentTypes();
  const [type, setType] = useState('');
  const [course, setCourse] = useState('');
  const [topic, setTopic] = useState('');
  const [assignedOnly, setAssignedOnly] = useState(false);
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [sort, setSort] = useState<SortBy>('name');
  const [inactiveDays, setInactiveDays] = useState(7);
  const [now] = useState(() => Date.now());

  const filters: Filters = { types: type ? [type] : [], course: course || undefined, topic: topic || undefined, assignedOnly, from: toDate(from), to: toDate(to) };
  const shown = filterColumns(columns, filters);
  const rows = sortRows(data.students, sort, shown, filters);
  const groups = [...new Set(shown.map((c) => c.entry.type))].map((tp) => ({ type: tp, count: shown.filter((c) => c.entry.type === tp).length }));
  const totals = new Map(rows.map((r) => [r.uid, studentTotals(r, shown, filters)]));
  // Batch totals: guests' practice isn't shared, so they would only pull averages down.
  const students = rows.filter((r) => !r.guest);
  const usedTypes = [...new Set(columns.map((c) => c.entry.type))];
  const usedTopics = [...new Set(columns.flatMap((c) => c.entry.topics))].sort((a, b) => vocab.topicName(a).localeCompare(vocab.topicName(b)));
  const inactive = inactiveStudents(data.students, inactiveDays, now);
  const typeName = (tp: string) => (contentTypes[tp] ? t(contentTypes[tp].labelKey) : tp);
  const itemHref = (c: Column) => `/batches/${batchId}/items/${encodeURIComponent(c.entry.key)}`;
  const studentHref = (r: StudentRow) => `/batches/${batchId}/students/${r.uid}`;
  const percentOf = (v: number | undefined) => (v === undefined ? '–' : `${Math.round(v)} %`);

  const csvRows = (): CsvCell[][] => {
    const scored = new Set(shown.filter((c) => rows.some((r) => scorePercent(cellOf(r, c.entry.key, filters)) !== undefined)).map((c) => c.entry.key));
    const header = [t('account.displayName'), t('guest.column'), t('dashboard.completion'), t('dashboard.done'), t('dashboard.score'), t('dashboard.minutes'), t('progress.lastActive'), t('game.streak')];
    for (const c of shown) header.push(`${typeName(c.entry.type)}: ${c.entry.title} (%)`, ...(scored.has(c.entry.key) ? [`${c.entry.title} (${t('dashboard.score')} %)`] : []));
    return [
      header,
      ...rows.map((r) => {
        if (r.guest) return [r.name, t('guest.yes')];
        const tot = totals.get(r.uid)!;
        const cells: CsvCell[] = [r.name, '', tot.completion, tot.done, tot.score, Math.round(tot.timeSec / 60), tot.lastActive?.toISOString().slice(0, 10), tot.streak];
        for (const c of shown) {
          const cell = cellOf(r, c.entry.key, filters);
          cells.push(cell?.percent ?? 0, ...(scored.has(c.entry.key) ? [scorePercent(cell)] : []));
        }
        return cells;
      }),
    ];
  };

  return (
    <>
      <Card as="section" aria-labelledby="overview-title" className={styles.card}>
        <div className={styles.cardHeader}>
          <h2 id="overview-title">{t('dashboard.overview', { count: data.students.length })}</h2>
          <CsvExport fileName={`overview-${batchId}`} rows={csvRows} disabled={!rows.length} />
        </div>
        <div className={styles.filters}>
          <Field label={t('dashboard.filter.type')}>
            {(p) => (
              <Select {...p} value={type} onChange={(e) => setType(e.target.value)}>
                <option value="">{t('dashboard.filter.all')}</option>
                {usedTypes.map((tp) => (
                  <option key={tp} value={tp}>
                    {typeName(tp)}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <Field label={t('catalog.filter.course')}>
            {(p) => (
              <Select {...p} value={course} onChange={(e) => setCourse(e.target.value)}>
                <option value="">{t('dashboard.filter.all')}</option>
                {vocab.courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <Field label={t('catalog.filter.topic')}>
            {(p) => (
              <Select {...p} value={topic} onChange={(e) => setTopic(e.target.value)}>
                <option value="">{t('dashboard.filter.all')}</option>
                {usedTopics.map((tp) => (
                  <option key={tp} value={tp}>
                    {vocab.topicName(tp)}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <Field label={t('dashboard.filter.from')}>{(p) => <Input {...p} type="date" value={from} max={to || undefined} onChange={(e) => setFrom(e.target.value)} />}</Field>
          <Field label={t('dashboard.filter.to')}>{(p) => <Input {...p} type="date" value={to} min={from || undefined} onChange={(e) => setTo(e.target.value)} />}</Field>
          <Field label={t('dashboard.sort.label')}>
            {(p) => (
              <Select {...p} value={sort} onChange={(e) => setSort(e.target.value as SortBy)}>
                {(['name', 'activity', 'completion', 'score'] as const).map((s) => (
                  <option key={s} value={s}>
                    {t(`dashboard.sort.${s}`)}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <div className={styles.checkboxField}>
            <Checkbox label={t('dashboard.filter.assignedOnly')} checked={assignedOnly} onChange={(e) => setAssignedOnly(e.target.checked)} />
          </div>
        </div>

        {!rows.length ? (
          <p className={styles.muted}>{t('dashboard.noStudents')}</p>
        ) : (
          <div className={styles.matrixScroll} tabIndex={0} role="region" aria-label={t('dashboard.matrixLabel')}>
            <table className={styles.matrix}>
              <thead>
                <tr>
                  <th scope="col" rowSpan={2} className={styles.sticky}>
                    {t('account.displayName')}
                  </th>
                  <th scope="col" rowSpan={2}>
                    {t('dashboard.completion')}
                  </th>
                  <th scope="col" rowSpan={2}>
                    {t('dashboard.score')}
                  </th>
                  <th scope="col" rowSpan={2}>
                    {t('progress.time')}
                  </th>
                  <th scope="col" rowSpan={2}>
                    {t('progress.lastActive')}
                  </th>
                  <th scope="col" rowSpan={2}>
                    {t('game.streak')}
                  </th>
                  {groups.map((g) => (
                    <th key={g.type} scope="colgroup" colSpan={g.count} className={styles.group}>
                      {typeName(g.type)}
                    </th>
                  ))}
                </tr>
                <tr>
                  {shown.map((c) => (
                    <th key={c.entry.key} scope="col" className={styles.itemHead}>
                      <Link to={itemHref(c)} title={c.entry.title}>
                        {c.entry.title}
                      </Link>
                      {c.assigned && <span className={styles.assigned}>{t('dashboard.assigned')}</span>}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => {
                  // Guests' practice stays in their browser: only their name, marked.
                  if (r.guest) {
                    return (
                      <tr key={r.uid}>
                        <th scope="row" className={styles.sticky}>
                          <Link to={studentHref(r)}>
                            <PersonName name={r.name} guest />
                          </Link>
                        </th>
                        <td colSpan={5 + shown.length} className={styles.muted}>
                          {t('guest.notShared')}
                        </td>
                      </tr>
                    );
                  }
                  const tot = totals.get(r.uid)!;
                  return (
                    <tr key={r.uid}>
                      <th scope="row" className={styles.sticky}>
                        <Link to={studentHref(r)}>{r.name}</Link>
                      </th>
                      <td data-number>{percentOf(tot.completion)}</td>
                      <td data-number>{percentOf(tot.score)}</td>
                      <td data-number>{formatDuration(tot.timeSec, t)}</td>
                      <td>{tot.lastActive ? formatRelative(tot.lastActive, i18n.language, now) : <span className={styles.muted}>{t('batchProgress.never')}</span>}</td>
                      <td data-number>{tot.streak ? t('game.days', { count: tot.streak }) : <span className={styles.muted}>–</span>}</td>
                      {shown.map((c) => {
                        const cell = cellOf(r, c.entry.key, filters);
                        const score = scorePercent(cell);
                        if (!cell) {
                          return (
                            <td key={c.entry.key} className={styles.cell} title={t('dashboard.cellNotStarted', { name: r.name, title: c.entry.title })}>
                              <span className={styles.muted}>–</span>
                            </td>
                          );
                        }
                        return (
                          <td
                            key={c.entry.key}
                            className={styles.cell}
                            data-level={level(cell.percent)}
                            title={t('dashboard.cellHint', { name: r.name, title: c.entry.title, percent: cell.percent, time: formatDuration(cell.timeSpentSec, t) })}
                          >
                            {cell.completed ? '✓' : `${cell.percent} %`}
                            {score !== undefined && <span className={styles.cellScore}>{Math.round(score)} %</span>}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr>
                  <th scope="row" className={styles.sticky}>
                    {t('dashboard.batchTotals')}
                  </th>
                  <td data-number>{percentOf(average(students.map((r) => totals.get(r.uid)!.completion)))}</td>
                  <td data-number>{percentOf(average(students.flatMap((r) => totals.get(r.uid)!.score ?? [])))}</td>
                  <td data-number>{formatDuration(students.reduce((n, r) => n + totals.get(r.uid)!.timeSec, 0), t)}</td>
                  <td />
                  <td />
                  {shown.map((c) => {
                    const it = itemTotals(c, students, filters);
                    return (
                      <td key={c.entry.key} className={styles.itemTotals} title={t('dashboard.itemTotalsHint', { opened: it.opened, completed: it.completed, total: students.length })}>
                        {t('dashboard.itemTotals', { opened: it.opened, completed: it.completed })}
                        {it.score !== undefined && <span className={styles.cellScore}>⌀ {Math.round(it.score)} %</span>}
                      </td>
                    );
                  })}
                </tr>
              </tfoot>
            </table>
          </div>
        )}
        <Legend score />
        <p className={styles.reads}>
          {t('dashboard.reads', { count: data.reads })}{' '}
          <Button size="s" variant="ghost" icon={<RefreshCw size={14} />} onClick={reload}>
            {t('dashboard.refresh')}
          </Button>
        </p>
      </Card>

      <Card as="section" aria-labelledby="inactive-title" className={styles.card}>
        <div className={styles.cardHeader}>
          <h2 id="inactive-title">{t('dashboard.inactive.title')}</h2>
          <Field label={t('dashboard.inactive.days')}>
            {(p) => (
              <Select {...p} value={inactiveDays} onChange={(e) => setInactiveDays(Number(e.target.value))}>
                {[3, 7, 14, 30].map((d) => (
                  <option key={d} value={d}>
                    {t('dashboard.inactive.option', { count: d })}
                  </option>
                ))}
              </Select>
            )}
          </Field>
        </div>
        {inactive.length === 0 ? (
          <p className={styles.muted}>{t('dashboard.inactive.none', { count: inactiveDays })}</p>
        ) : (
          <ul className={styles.inactive}>
            {inactive.map(({ row, lastActive }) => (
              <li key={row.uid}>
                <Link to={studentHref(row)}>{row.name}</Link>
                <span className={styles.muted}>{lastActive ? t('dashboard.inactive.since', { when: formatRelative(lastActive, i18n.language, now) }) : t('dashboard.inactive.never')}</span>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </>
  );
}

const average = (values: readonly number[]) => (values.length ? values.reduce((a, b) => a + b, 0) / values.length : undefined);

/** The colour steps with their ranges, so colour is never the only key. */
export function Legend({ score = false, label }: { score?: boolean; label?: string }) {
  const { t } = useTranslation();
  return (
    <div className={styles.legend}>
      <span>{label ?? t('dashboard.legend')}</span>
      {['0–24', '25–49', '50–74', '75–99', '100'].map((range, i) => (
        <span key={range} className={styles.legendStep}>
          <span className={styles.swatch} data-level={i} aria-hidden="true" />
          {range} %
        </span>
      ))}
      {score && <span>{t('dashboard.legendScore')}</span>}
    </div>
  );
}
