import { CircleCheck, Info, Trophy } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { usePageTitle } from '../../app/usePageTitle';
import { Button, IconButton } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { Celebration } from '../../ui/Celebration';
import { CodeEditor } from '../../ui/CodeEditor';
import { useConfirm, usePrompt } from '../../ui/Confirm';
import { CountBadge } from '../../ui/CountBadge';
import { CsvExport } from '../../ui/CsvExport';
import { Dialog } from '../../ui/Dialog';
import { EmptyState } from '../../ui/EmptyState';
import { Markdown } from '../../ui/Markdown';
import { ProgressBar, ProgressRing } from '../../ui/Progress';
import { QrCode } from '../../ui/QrCode';
import { Skeleton } from '../../ui/Skeleton';
import { Tabs } from '../../ui/Tabs';
import { PersonName } from '../../ui/PersonName';
import { LanguageFlags } from '../../ui/LanguageFlags';
import { Tag } from '../../ui/Tag';
import { useToast } from '../../ui/Toast';
import styles from './DevUiPage.module.css';

const COURSES = ['data-science', 'data-analytics', 'cloud-computing', 'cloud-engineering'] as const;

const SAMPLE_MARKDOWN = `A **bold** claim, some \`inline code\` and a [link](https://pandas.pydata.org).

- first
- second

> An explanation shown after answering.

\`\`\`python
import pandas as pd
df = pd.read_csv("data.csv")  # load
print(df.shape[0] * 2)
\`\`\`

\`\`\`sql
SELECT museum_id, AVG(sale_price) AS avg_price
FROM works JOIN product_prices USING (work_id)
GROUP BY museum_id;
\`\`\`
`;

export function DevUiPage() {
  const { t } = useTranslation();
  const toast = useToast();
  const confirm = useConfirm();
  const prompt = usePrompt();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [celebrating, setCelebrating] = useState(false);
  const [sqlSample, setSqlSample] = useState('SELECT name, style\nFROM works\nWHERE style = \'Baroque\';');
  usePageTitle(t('devUi.title'));

  return (
    <>
      <h1>{t('devUi.title')}</h1>

      <section className={styles.section}>
        <h2>{t('devUi.buttons')}</h2>
        <div className={styles.row}>
          <Button variant="primary">{t('devUi.primary')}</Button>
          <Button>{t('devUi.secondary')}</Button>
          <Button variant="ghost">{t('devUi.ghost')}</Button>
          <Button variant="danger">{t('devUi.danger')}</Button>
          <Button size="s" icon={<CircleCheck size={16} />}>
            {t('devUi.small')}
          </Button>
          <Button disabled>{t('devUi.disabled')}</Button>
          <IconButton label={t('devUi.info')} icon={<Info size={20} />} />
        </div>
      </section>

      <section className={styles.section}>
        <h2>{t('devUi.tags')}</h2>
        <div className={styles.row}>
          {COURSES.map((course) => (
            <Tag key={course} color={`var(--course-${course})`}>
              {course}
            </Tag>
          ))}
          <Tag>pandas</Tag>
          <CountBadge count={3} label={t('reports.openCount', { count: 3 })} />
          <CountBadge count={120} label={t('reports.openCount', { count: 120 })} />
          <PersonName name="Ada" />
          <PersonName name="Night Owl" guest />
          <LanguageFlags langs={['en']} />
          <LanguageFlags langs={['en', 'de']} />
          <QrCode value="https://example.org/#/live/demo" label={t('live.qrLabel')} size={96} />
        </div>
      </section>

      <section className={styles.section}>
        <h2>{t('devUi.progress')}</h2>
        <div className={styles.stack}>
          <ProgressBar value={35} label={t('devUi.progress')} />
          <ProgressBar value={100} label={t('devUi.progress')} />
          <div className={styles.row}>
            <ProgressRing value={0} label={t('devUi.progress')} />
            <ProgressRing value={62} label={t('devUi.progress')} />
            <ProgressRing value={100} label={t('devUi.progress')} size={56} />
          </div>
        </div>
      </section>

      <section className={styles.section}>
        <h2>{t('devUi.cards')}</h2>
        <div className={styles.grid}>
          <Card>
            <h3>{t('devUi.card')}</h3>
            <Skeleton lines={3} />
          </Card>
          <Card>
            <EmptyState icon={<Info size={28} />} title={t('devUi.empty')} />
          </Card>
        </div>
      </section>

      <section className={styles.section}>
        <h2>{t('devUi.overlays')}</h2>
        <div className={styles.row}>
          <Button onClick={() => setDialogOpen(true)}>{t('devUi.openDialog')}</Button>
          <Button onClick={async () => toast(String(await confirm(t('devUi.confirmBody'), { confirmLabel: t('ui.delete'), danger: true })))}>{t('devUi.confirm')}</Button>
          <Button onClick={async () => toast(String(await prompt(t('devUi.promptLabel'), { initial: 'Ada' })))}>{t('devUi.prompt')}</Button>
          <Button onClick={() => toast(t('devUi.toastInfo'))}>{t('devUi.toast')}</Button>
          <Button onClick={() => toast(t('devUi.toastSuccess'), 'success')}>{t('devUi.toast')} ✓</Button>
          <Button onClick={() => toast(t('devUi.toastError'), 'error')}>{t('devUi.toast')} ✗</Button>
          <Button onClick={() => setCelebrating(true)}>{t('devUi.celebration')}</Button>
        </div>
        {celebrating && (
          <Celebration icon={<Trophy size={28} />} kicker={t('game.badgeEarned')} title={t('devUi.celebrationTitle')} onClose={() => setCelebrating(false)}>
            {t('devUi.celebrationBody')}
          </Celebration>
        )}
        <Dialog
          open={dialogOpen}
          onClose={() => setDialogOpen(false)}
          title={t('devUi.dialogTitle')}
          footer={
            <Button variant="primary" onClick={() => setDialogOpen(false)}>
              {t('ui.close')}
            </Button>
          }
        >
          <p>{t('devUi.dialogBody')}</p>
        </Dialog>
      </section>

      <section className={styles.section}>
        <h2>{t('devUi.tabsAndMarkdown')}</h2>
        <Tabs
          label={t('devUi.tabsAndMarkdown')}
          tabs={[
            { id: 'rendered', label: t('devUi.rendered'), content: <Markdown source={SAMPLE_MARKDOWN} /> },
            { id: 'source', label: t('devUi.source'), content: <pre>{SAMPLE_MARKDOWN}</pre> },
          ]}
        />
      </section>

      <section className={styles.section}>
        <h2>{t('devUi.csvExport')}</h2>
        <CsvExport
          fileName="sample"
          rows={() => [
            ['Name', 'Score'],
            ['Ada', 87.5],
          ]}
        />
      </section>

      <section className={styles.section}>
        <h2>{t('devUi.codeEditor')}</h2>
        <CodeEditor value={sqlSample} onChange={setSqlSample} schema={{ works: ['work_id', 'name', 'style'], museums: ['museum_id', 'name', 'city'] }} label={t('devUi.codeEditor')} />
      </section>
    </>
  );
}
