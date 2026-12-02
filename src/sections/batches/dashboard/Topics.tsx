import { ListChecks } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useVocabulary } from '../../../catalog/useCatalog';
import type { Catalog } from '../../../content/schema';
import { loadAttemptsOf, type BatchStudents } from '../../../data/dashboard';
import { Button } from '../../../ui/Button';
import { Card } from '../../../ui/Card';
import { CsvExport } from '../../../ui/CsvExport';
import { level, Legend } from './Overview';
import { weakTopics, type Column, type QuestionResults } from './model';
import { questionResultsOf } from './useDashboard';
import styles from './Dashboard.module.css';

// Weak topics: completion and correctness per topic tag, for the batch and per student.

type Detail = Record<string, Record<string, QuestionResults>>;

export function Topics({ catalog, batchId, columns, data }: { catalog: Catalog; batchId: string; columns: Column[]; data: BatchStudents }) {
  const { t } = useTranslation();
  const vocab = useVocabulary(catalog);
  const [detail, setDetail] = useState<{ status: 'idle' } | { status: 'loading' } | { status: 'ready'; results: Detail; attempts: number } | { status: 'error' }>({ status: 'idle' });
  const results = detail.status === 'ready' ? detail.results : {};
  // Guests' practice isn't shared: they have no topics to show.
  const students = data.students.filter((s) => !s.guest);
  const topics = weakTopics(students, columns, results);
  const perStudent = students
    .map((s) => ({ student: s, topics: new Map(weakTopics([s], columns, results).map((x) => [x.topic, x])) }))
    .sort((a, b) => a.student.name.localeCompare(b.student.name));
  const percent = (v: number | undefined) => (v === undefined ? '–' : `${Math.round(v)} %`);
  // The heatmap shows correctness: topics without any scored result would only be dashes.
  const scored = topics.filter((x) => x.correctness !== undefined);

  const loadDetail = async () => {
    setDetail({ status: 'loading' });
    try {
      const attempts = await loadAttemptsOf(students.map((s) => s.uid));
      setDetail({ status: 'ready', results: await questionResultsOf(catalog, attempts), attempts: attempts.length });
    } catch {
      setDetail({ status: 'error' });
    }
  };

  const csvRows = () => [
    [t('dashboard.topics.topic'), t('dashboard.topics.correctness'), t('dashboard.completion'), t('dashboard.topics.samples'), t('dashboard.topics.items')],
    ...topics.map((x) => [vocab.topicName(x.topic), x.correctness, x.completion, x.samples, x.items]),
  ];

  return (
    <>
      <Card as="section" aria-labelledby="topics-title" className={styles.card}>
        <div className={styles.cardHeader}>
          <h2 id="topics-title">{t('dashboard.topics.title')}</h2>
          <CsvExport fileName={`topics-${batchId}`} rows={csvRows} disabled={!topics.length} />
        </div>
        <p className={styles.muted}>{t('dashboard.topics.intro')}</p>
        <div className={styles.actions}>
          {detail.status === 'ready' ? (
            <span>{t('dashboard.topics.byQuestion', { count: detail.attempts })}</span>
          ) : (
            <Button size="s" icon={<ListChecks size={16} />} onClick={() => void loadDetail()} disabled={detail.status === 'loading'}>
              {detail.status === 'loading' ? t('dashboard.loading') : t('dashboard.topics.loadQuestions')}
            </Button>
          )}
          {detail.status === 'error' && <span role="alert">{t('dashboard.loadError')}</span>}
        </div>
        {topics.length === 0 ? (
          <p className={styles.muted}>{t('dashboard.topics.none')}</p>
        ) : (
          <div className={styles.tableScroll}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th scope="col">{t('dashboard.topics.topic')}</th>
                  <th scope="col">{t('dashboard.topics.correctness')}</th>
                  <th scope="col">{t('dashboard.completion')}</th>
                  <th scope="col">{t('dashboard.topics.samples')}</th>
                </tr>
              </thead>
              <tbody>
                {topics.map((x) => (
                  <tr key={x.topic}>
                    <th scope="row">
                      <Link to={`/topic/${x.topic}`}>{vocab.topicName(x.topic)}</Link>
                      <span className={styles.muted}> · {t('dashboard.topics.itemCount', { count: x.items })}</span>
                    </th>
                    <td>
                      <span className={styles.bar} aria-hidden="true">
                        <span style={{ width: `${x.correctness ?? 0}%` }} />
                      </span>
                      {percent(x.correctness)}
                    </td>
                    <td>
                      <span className={styles.bar} aria-hidden="true">
                        <span style={{ width: `${x.completion}%` }} />
                      </span>
                      {percent(x.completion)}
                    </td>
                    <td data-number>{x.samples}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className={styles.muted}>{t('dashboard.topics.followUp')}</p>
      </Card>

      {scored.length > 0 && students.length > 0 && (
        <Card as="section" aria-labelledby="heatmap-title" className={styles.card}>
          <h2 id="heatmap-title">{t('dashboard.topics.heatmap')}</h2>
          <p className={styles.muted}>{t('dashboard.topics.heatmapIntro')}</p>
          <div className={styles.matrixScroll} tabIndex={0} role="region" aria-label={t('dashboard.topics.heatmap')}>
            <table className={styles.matrix}>
              <thead>
                <tr>
                  <th scope="col" className={styles.sticky}>
                    {t('account.displayName')}
                  </th>
                  {scored.map((x) => (
                    <th key={x.topic} scope="col" className={styles.itemHead}>
                      {vocab.topicName(x.topic)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {perStudent.map(({ student, topics: mine }) => (
                  <tr key={student.uid}>
                    <th scope="row" className={styles.sticky}>
                      <Link to={`/batches/${batchId}/students/${student.uid}`}>{student.name}</Link>
                    </th>
                    {scored.map((x) => {
                      const v = mine.get(x.topic)?.correctness;
                      return (
                        <td key={x.topic} className={styles.cell} data-level={v === undefined ? undefined : level(v)} title={`${student.name} · ${vocab.topicName(x.topic)}`}>
                          {v === undefined ? <span className={styles.muted}>–</span> : `${Math.round(v)} %`}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Legend label={t('dashboard.topics.legend')} />
        </Card>
      )}
    </>
  );
}
