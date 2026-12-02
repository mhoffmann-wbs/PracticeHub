import { Database, Pencil, Plus } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router';
import { RequireInstructor } from '../../app/RequireInstructor';
import { usePageTitle } from '../../app/usePageTitle';
import { WithCatalog } from '../../catalog/WithCatalog';
import type { Catalog } from '../../content/schema';
import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { Tag } from '../../ui/Tag';
import { QuizHeader } from '../quizzes/QuizHeader';
import styles from './Warmups.module.css';

/** Warmups that use a dataset. */
export const warmupsUsing = (catalog: Catalog, id: string) => catalog.entries.filter((e) => e.type === 'warmup' && e.dataset === id);

/** Instructors: the datasets warmups can use (/warmups/datasets). */
export function DatasetsPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  usePageTitle(t('datasets.title'));
  return (
    <RequireInstructor>
      <QuizHeader
        title={t('datasets.title')}
        description={t('datasets.intro')}
        backTo="/warmups"
        backLabel={t('warmup.back')}
        actions={
          <Button icon={<Plus size={18} />} onClick={() => navigate('/warmups/datasets/new')}>
            {t('datasets.new')}
          </Button>
        }
      />
      <WithCatalog>
        {(catalog) => (
          <ul className={styles.datasetList}>
            {catalog.datasets.map((d) => {
              const used = warmupsUsing(catalog, d.id);
              return (
                <li key={d.id}>
                  <Card as="section" className={styles.importCard} aria-labelledby={`dataset-${d.id}`}>
                    <div className={styles.tableHead}>
                      <Database size={18} aria-hidden="true" />
                      <h2 id={`dataset-${d.id}`} className={styles.datasetName}>
                        {d.title}
                      </h2>
                      <Tag>{d.kind === 'sqlite' ? t('datasets.kindSqlite') : t('datasets.kindFiles')}</Tag>
                    </div>
                    <p className={styles.columns}>
                      {d.id}
                      {d.files && ` · ${d.files.join(' · ')}`}
                    </p>
                    <p className={styles.muted}>
                      {used.length ? t('datasets.usedBy', { count: used.length }) : t('datasets.unused')}
                      {used.map((e, i) => (
                        <span key={e.id}>
                          {i ? ', ' : ' '}
                          <Link to={`/warmups/${e.id}`}>{e.title}</Link>
                        </span>
                      ))}
                    </p>
                    <div>
                      <Button size="s" icon={<Pencil size={14} />} onClick={() => navigate(`/warmups/datasets/${d.id}/edit`)} aria-label={t('datasets.editNamed', { title: d.title })}>
                        {t('datasets.edit')}
                      </Button>
                    </div>
                  </Card>
                </li>
              );
            })}
          </ul>
        )}
      </WithCatalog>
    </RequireInstructor>
  );
}
