import { Flag, Link2, SquarePen, Trash2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { RequireInstructor } from '../../app/RequireInstructor';
import { useContentTypes } from '../../app/SectionsContext';
import { usePageTitle } from '../../app/usePageTitle';
import { WithCatalog } from '../../catalog/WithCatalog';
import type { Catalog } from '../../content/schema';
import { editorLink, groupReports, REPORT_STATUSES, waitingOnPulls, type Report, type ReportGroup, type ReportStatus } from '../../data/reportModel';
import { answerReport, deleteReport, settlePull, useReportInbox } from '../../data/reports';
import { useSession } from '../../data/session';
import { usePublisher } from '../../publish/session';
import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { useConfirm } from '../../ui/Confirm';
import { EmptyState } from '../../ui/EmptyState';
import { Field, FormError, Select } from '../../ui/Field';
import { Skeleton } from '../../ui/Skeleton';
import { Tag } from '../../ui/Tag';
import { useToast } from '../../ui/Toast';
import { useAction } from '../../ui/useAction';
import { ReportMeta } from './parts';
import styles from './Reports.module.css';

export function InboxPage() {
  const { t } = useTranslation();
  usePageTitle(t('reports.inboxTitle'));
  return (
    <RequireInstructor>
      <WithCatalog>{(catalog) => <Inbox catalog={catalog} />}</WithCatalog>
    </RequireInstructor>
  );
}

function Inbox({ catalog }: { catalog: Catalog }) {
  const { t } = useTranslation();
  const session = useSession();
  const [show, setShow] = useState<'open' | 'answered'>('open');
  const reports = useReportInbox(show);
  const open = session.status === 'signedIn' ? session.openReports : undefined;
  const pulls = useMergedPulls(show === 'open' && reports.status === 'ready' ? reports.data : undefined);

  return (
    <>
      <h1>{t('reports.inboxTitle')}</h1>
      <p className={styles.muted}>{t('reports.inboxIntro')}</p>
      <div role="tablist" aria-label={t('reports.show')} className="tabs">
        <button type="button" role="tab" aria-selected={show === 'open'} onClick={() => setShow('open')}>
          {open ? t('reports.tabOpenCount', { count: open }) : t('reports.tabOpen')}
        </button>
        <button type="button" role="tab" aria-selected={show === 'answered'} onClick={() => setShow('answered')}>
          {t('reports.tabAnswered')}
        </button>
      </div>
      {pulls.waiting > 0 && !pulls.connected && (
        <p className={styles.notice}>
          {t('reports.connectForPulls', { count: pulls.waiting })}{' '}
          <Button size="s" icon={<Link2 size={14} />} disabled={pulls.connecting} onClick={() => void pulls.connect()}>
            {t('publish.connect')}
          </Button>
        </p>
      )}
      {reports.status === 'loading' && <Skeleton lines={4} height={20} />}
      {reports.status === 'error' && <p role="alert">{t('errors.unknown')}</p>}
      {reports.status === 'ready' &&
        (reports.data.length === 0 ? (
          <EmptyState icon={<Flag size={28} />} title={show === 'open' ? t('reports.noneOpen') : t('reports.noneAnswered')} />
        ) : (
          <div className={styles.groups}>
            {groupReports(reports.data).map((g) => (
              <Group key={g.contentKey} group={g} catalog={catalog} />
            ))}
          </div>
        ))}
    </>
  );
}

/**
 * Open reports whose pull request was merged are marked fixed (with a reply), those whose pull
 * request was closed unmerged forget it. Each pull request is checked once per visit, and only
 * with GitHub connected (Spark plan: no server to watch GitHub).
 */
function useMergedPulls(reports: readonly Report[] | undefined) {
  const { t } = useTranslation();
  const publisher = usePublisher();
  const github = publisher.github;
  const checked = useRef(new Set<number>());
  const waiting = reports ? waitingOnPulls(reports) : new Map<number, string[]>();
  useEffect(() => {
    if (!reports || !github) return;
    for (const [pull, ids] of waitingOnPulls(reports)) {
      if (checked.current.has(pull)) continue;
      checked.current.add(pull);
      void github
        .pullState(pull)
        .then(async (state) => {
          if (state === 'open') return;
          await settlePull(
            reports.filter((r) => ids.includes(r.id)),
            state === 'merged',
            t('reports.fixedByPull', { number: pull }),
          );
        })
        .catch(() => checked.current.delete(pull));
    }
  }, [reports, github, t]);
  return { waiting: waiting.size, connected: !!github, connecting: publisher.connecting, connect: publisher.connect };
}

function Group({ group, catalog }: { group: ReportGroup; catalog: Catalog }) {
  const { t } = useTranslation();
  const contentTypes = useContentTypes();
  const entry = catalog.entries.find((e) => e.key === group.contentKey);
  const type = entry && contentTypes[entry.type];
  return (
    <Card as="section" aria-label={entry?.title ?? group.contentKey}>
      <h2 className={styles.groupTitle}>
        {type && <type.icon size={18} aria-hidden="true" />}
        {entry && type ? <Link to={type.href(entry.id)}>{entry.title}</Link> : group.contentKey}
        <span className={styles.muted}>{t('reports.count', { count: group.reports.length })}</span>
      </h2>
      {!entry && <p className={styles.muted}>{t('reports.itemGone')}</p>}
      <ul className={styles.list}>
        {group.reports.map((r) => (
          <li key={r.id}>
            <InboxReport
              report={r}
              changed={r.version !== catalog.version}
              editHref={
                entry && type
                  ? editorLink(
                      type.href(entry.id),
                      r.itemId,
                      group.reports.filter((x) => x.itemId === r.itemId && x.status === 'open').map((x) => x.id),
                    )
                  : undefined
              }
            />
          </li>
        ))}
      </ul>
    </Card>
  );
}

function InboxReport({ report, changed, editHref }: { report: Report; changed: boolean; editHref?: string }) {
  const { t } = useTranslation();
  const toast = useToast();
  const confirm = useConfirm();
  const { pending, error, run } = useAction();
  const [status, setStatus] = useState<ReportStatus>(report.status === 'open' ? 'fixed' : report.status);
  const [reply, setReply] = useState(report.reply ?? '');

  const save = async () => {
    if ((await run(() => answerReport(report.id, status, reply))).ok) toast(t('reports.saved'), 'success');
  };
  const remove = async () => {
    if (!(await confirm(t('reports.confirmDelete'), { confirmLabel: t('ui.delete'), danger: true }))) return;
    if ((await run(() => deleteReport(report.id))).ok) toast(t('reports.deleted'), 'success');
  };

  return (
    <article className={styles.report} aria-label={t('reports.reportBy', { name: report.displayName })}>
      <ReportMeta report={report} />
      <p className={styles.reporter}>
        {t('reports.by', { name: report.displayName })}
        {changed && <Tag>{t('reports.changedSince')}</Tag>}
      </p>
      <form
        className={styles.answer}
        onSubmit={(e) => {
          e.preventDefault();
          void save();
        }}
      >
        <Field label={t('reports.status')}>
          {(p) => (
            <Select {...p} value={status} onChange={(e) => setStatus(e.target.value as ReportStatus)}>
              {REPORT_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {t(`reports.statusName.${s}`)}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <Field label={t('reports.reply')} hint={t('reports.replyHint')}>
          {(p) => <textarea {...p} className={styles.textarea} rows={2} maxLength={1000} value={reply} onChange={(e) => setReply(e.target.value)} />}
        </Field>
        <div className={styles.actions}>
          <Button type="submit" variant="primary" size="s" disabled={pending}>
            {t('reports.saveAnswer')}
          </Button>
          {editHref && (
            <Link to={editHref} className={styles.editLink}>
              <SquarePen size={16} aria-hidden="true" />
              {t('reports.openInEditor')}
            </Link>
          )}
          {report.status !== 'open' && (
            <Button size="s" variant="ghost" icon={<Trash2 size={14} />} disabled={pending} onClick={() => void remove()}>
              {t('ui.delete')}
            </Button>
          )}
        </div>
        <FormError>{error}</FormError>
      </form>
    </article>
  );
}
