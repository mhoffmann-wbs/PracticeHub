import { Archive, ArchiveRestore, ArrowLeft, CalendarPlus, Copy, KeyRound, Pencil, Trash2, UserMinus } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, NavLink, useParams } from 'react-router';
import { NotFound } from '../../app/NotFound';
import { usePageTitle } from '../../app/usePageTitle';
import { useVocabulary } from '../../catalog/useCatalog';
import { WithCatalog } from '../../catalog/WithCatalog';
import type { Catalog } from '../../content/schema';
import {
  createJoinCode,
  DEFAULT_CODE_DAYS,
  deleteJoinCode,
  removeMember,
  setAllowGuests,
  setArchived,
  setCodeExpiry,
  updateBatch,
  useBatch,
  useJoinCodes,
  useMembers,
} from '../../data/batches';
import { removeGuests } from '../../data/guests';
import { formatCode } from '../../data/joinCodes';
import type { Batch, Member } from '../../data/schemas';
import { Button, IconButton } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { Dialog } from '../../ui/Dialog';
import { Checkbox, Field, FormError, FormStack, Input } from '../../ui/Field';
import { PersonName } from '../../ui/PersonName';
import { Skeleton } from '../../ui/Skeleton';
import { Tag } from '../../ui/Tag';
import { useToast } from '../../ui/Toast';
import { useAction } from '../../ui/useAction';
import { useBatchAssignments } from '../../data/assignments';
import type { Assignment } from '../../data/assignmentModel';
import { BatchAssignments } from './BatchAssignments';
import { SectionPanels } from './SectionPanels';
import { BatchForm } from './BatchForm';
import styles from './Batches.module.css';
import { RequireInstructor } from '../../app/RequireInstructor';
import { useBatchStudents } from '../../data/dashboard';
import { Overview } from './dashboard/Overview';
import { Topics } from './dashboard/Topics';
import { useColumns } from './dashboard/useDashboard';
import dashboardStyles from './dashboard/Dashboard.module.css';

type View = 'overview' | 'topics' | 'manage';

/** A batch: the dashboard (overview, weak topics) and managing members, passwords and assignments. */
function BatchPage({ view }: { view: View }) {
  const { batchId = '' } = useParams();
  return (
    <RequireInstructor>
      <WithCatalog>{(catalog) => <BatchLoader catalog={catalog} batchId={batchId} view={view} />}</WithCatalog>
    </RequireInstructor>
  );
}

export const BatchOverviewPage = () => <BatchPage view="overview" />;
export const BatchTopicsPage = () => <BatchPage view="topics" />;
export const BatchManagePage = () => <BatchPage view="manage" />;

function BatchLoader({ catalog, batchId, view }: { catalog: Catalog; batchId: string; view: View }) {
  const batch = useBatch(batchId);
  if (batch.status === 'loading') return <Skeleton lines={6} height={20} />;
  if (batch.status === 'error' || !batch.data) return <NotFound />;
  return <BatchView catalog={catalog} batch={batch.data} view={view} />;
}

function BatchView({ catalog, batch, view }: { catalog: Catalog; batch: Batch; view: View }) {
  const { t, i18n } = useTranslation();
  const vocab = useVocabulary(catalog);
  usePageTitle(batch.name);
  const [editing, setEditing] = useState(false);
  const archive = useAction();
  const assignments = useBatchAssignments(batch.id);

  return (
    <>
      <Link to="/batches" className={styles.back}>
        <ArrowLeft size={16} aria-hidden="true" />
        {t('nav.batches')}
      </Link>
      <div className={styles.header}>
        <div>
          <h1>{batch.name}</h1>
          <div className={styles.meta}>
            <Tag color={`var(--course-${batch.course}, var(--muted))`}>{vocab.courseName(batch.course)}</Tag>
            {(batch.startDate || batch.endDate) && (
              <span>
                {batch.startDate ?? '…'} – {batch.endDate ?? '…'}
              </span>
            )}
            {batch.archived && <Tag>{t('batch.archived')}</Tag>}
          </div>
          {batch.instructorEmails.length > 0 && <p className={styles.muted}>{t('batch.coInstructorsList', { emails: batch.instructorEmails.join(', ') })}</p>}
        </div>
        <div className={styles.headerActions}>
          <Button icon={<Pencil size={16} />} onClick={() => setEditing(true)}>
            {t('batch.edit')}
          </Button>
          <Button
            icon={batch.archived ? <ArchiveRestore size={16} /> : <Archive size={16} />}
            disabled={archive.pending}
            onClick={() => void archive.run(() => setArchived(batch.id, !batch.archived))}
          >
            {batch.archived ? t('batch.unarchive') : t('batch.archive')}
          </Button>
        </div>
      </div>
      {batch.archived && <p className={styles.notice}>{t('batch.archivedHint')}</p>}
      <nav className={dashboardStyles.tabs} aria-label={t('dashboard.views')}>
        <NavLink to={`/batches/${batch.id}`} end>
          {t('dashboard.tabOverview')}
        </NavLink>
        <NavLink to={`/batches/${batch.id}/topics`}>{t('dashboard.tabTopics')}</NavLink>
        <NavLink to={`/batches/${batch.id}/manage`}>{t('dashboard.tabManage')}</NavLink>
      </nav>
      {view === 'manage' ? (
        <>
          <div className={styles.columns}>
            <JoinCodes batch={batch} locale={i18n.language} />
            <Members batch={batch} locale={i18n.language} />
          </div>
          <BatchAssignments catalog={catalog} batch={batch} assignments={assignments} />
        </>
      ) : assignments.status === 'ready' ? (
        <Dashboard catalog={catalog} batchId={batch.id} assignments={assignments.data} view={view} />
      ) : assignments.status === 'error' ? (
        <p role="alert">{t('dashboard.loadError')}</p>
      ) : (
        <Skeleton lines={8} />
      )}

      {editing && (
        <BatchForm
          catalog={catalog}
          title={t('batch.edit')}
          submitLabel={t('profile.save')}
          initial={{ ...batch }}
          onClose={() => setEditing(false)}
          onSubmit={(input) => updateBatch(batch, input)}
        />
      )}
    </>
  );
}

/** The dashboard reads the students' summaries (one document each) and nothing else. */
function Dashboard({ catalog, batchId, assignments, view }: { catalog: Catalog; batchId: string; assignments: Assignment[]; view: 'overview' | 'topics' }) {
  const { t } = useTranslation();
  const [students, reload] = useBatchStudents(batchId);
  const columns = useColumns(catalog, assignments);
  if (students.status === 'error') {
    return (
      <p role="alert">
        {t('dashboard.loadError')} <Button size="s" onClick={reload}>{t('catalog.retry')}</Button>
      </p>
    );
  }
  if (students.status === 'loading') return <Skeleton lines={8} />;
  return view === 'topics' ? (
    <Topics catalog={catalog} batchId={batchId} columns={columns} data={students.data} />
  ) : (
    <>
      <Overview catalog={catalog} batchId={batchId} columns={columns} data={students.data} reload={reload} />
      <SectionPanels batchId={batchId} />
    </>
  );
}

function JoinCodes({ batch, locale }: { batch: Batch; locale: string }) {
  const { t } = useTranslation();
  const toast = useToast();
  const codes = useJoinCodes(batch.id);
  const [custom, setCustom] = useState('');
  const action = useAction();
  // When the page opened; enough to tell valid from expired passwords.
  const [now] = useState(() => Date.now());
  const date = (d: Date) => d.toLocaleDateString(locale, { day: 'numeric', month: 'short', year: 'numeric' });

  const copy = (code: string) =>
    void navigator.clipboard.writeText(formatCode(code)).then(
      () => toast(t('batch.copied'), 'success'),
      () => undefined,
    );

  return (
    <Card as="section" aria-labelledby="codes-title">
      <h2 id="codes-title">
        <KeyRound size={20} aria-hidden="true" /> {t('batch.passwords')}
      </h2>
      <p className={styles.muted}>{t('batch.passwordsIntro', { days: DEFAULT_CODE_DAYS })}</p>
      {codes.status === 'loading' && <Skeleton lines={2} />}
      {codes.status === 'ready' && codes.data.length === 0 && <p>{t('batch.noPasswords')}</p>}
      {codes.status === 'ready' && codes.data.length > 0 && (
        <ul className={styles.codes}>
          {codes.data.map((c) => {
            const expires = c.expiresAt.toDate();
            const expired = expires.getTime() < now;
            return (
              <li key={c.code} data-expired={expired || undefined}>
                <code className={styles.code}>{formatCode(c.code)}</code>
                <span className={styles.muted}>{expired ? t('batch.expired', { date: date(expires) }) : t('batch.validUntil', { date: date(expires) })}</span>
                <span className={styles.codeActions}>
                  <IconButton label={t('batch.copy')} icon={<Copy size={16} />} onClick={() => copy(c.code)} />
                  <IconButton
                    label={t('batch.extend', { days: DEFAULT_CODE_DAYS })}
                    icon={<CalendarPlus size={16} />}
                    onClick={() => void action.run(() => setCodeExpiry(c.code, new Date(Math.max(Date.now(), expires.getTime()) + DEFAULT_CODE_DAYS * 86_400_000)))}
                  />
                  <IconButton label={t('batch.deletePassword')} icon={<Trash2 size={16} />} onClick={() => void action.run(() => deleteJoinCode(c.code))} />
                </span>
              </li>
            );
          })}
        </ul>
      )}
      <FormStack
        onSubmit={(e) => {
          e.preventDefault();
          void action.run(() => createJoinCode(batch.id, custom || undefined)).then((r) => r.ok && setCustom(''));
        }}
      >
        <Field label={t('batch.customPassword')} hint={t('batch.customPasswordHint')}>
          {(p) => <Input {...p} autoComplete="off" spellCheck={false} value={custom} onChange={(e) => setCustom(e.target.value)} />}
        </Field>
        <FormError>{action.error}</FormError>
        <div>
          <Button type="submit" disabled={action.pending || batch.archived}>
            {custom ? t('batch.addCustom') : t('batch.generate')}
          </Button>
        </div>
      </FormStack>
    </Card>
  );
}

function Members({ batch, locale }: { batch: Batch; locale: string }) {
  const { t } = useTranslation();
  const members = useMembers(batch.id);
  const [removing, setRemoving] = useState<Member | 'guests'>();
  const remove = useAction();
  const toggle = useAction();
  const guests = members.status === 'ready' ? members.data.filter((m) => m.guest) : [];
  const removeGuestsOf = (list: readonly Member[]) => removeGuests(batch.id, list.map((m) => ({ uid: m.uid, alias: m.displayName, code: m.code, joinedAt: m.joinedAt })));

  return (
    <Card as="section" aria-labelledby="members-title">
      <h2 id="members-title">{t('batch.members', { count: members.status === 'ready' ? members.data.length : 0 })}</h2>
      <div className={styles.guestSettings}>
        <Checkbox checked={batch.allowGuests} disabled={toggle.pending || batch.archived} onChange={(e) => void toggle.run(() => setAllowGuests(batch.id, e.target.checked))} label={t('guest.allow')} />
        <p className={styles.muted}>{t('guest.allowHint')}</p>
        {guests.length > 0 && (
          <Button size="s" variant="danger" icon={<Trash2 size={16} />} onClick={() => setRemoving('guests')}>
            {t('guest.deleteAll', { count: guests.length })}
          </Button>
        )}
        <FormError>{toggle.error}</FormError>
      </div>
      {members.status === 'loading' && <Skeleton lines={4} />}
      {members.status === 'ready' && members.data.length === 0 && <p className={styles.muted}>{t('batch.noMembers')}</p>}
      {members.status === 'ready' && members.data.length > 0 && (
        <table className={styles.table}>
          <thead>
            <tr>
              <th scope="col">{t('account.displayName')}</th>
              <th scope="col">{t('batch.joinedAt')}</th>
              <th scope="col">
                <span className="visually-hidden">{t('batch.actions')}</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {members.data.map((m) => (
              <tr key={m.uid}>
                <td>
                  <PersonName name={m.displayName} guest={m.guest} />
                </td>
                <td>{m.joinedAt?.toDate().toLocaleDateString(locale) ?? '…'}</td>
                <td className={styles.actionCell}>
                  <IconButton label={t('batch.remove', { name: m.displayName })} icon={<UserMinus size={16} />} onClick={() => setRemoving(m)} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <Dialog
        open={removing !== undefined}
        onClose={() => setRemoving(undefined)}
        title={removing === 'guests' ? t('guest.deleteAllTitle') : t('batch.removeTitle', { name: removing?.displayName })}
        footer={
          <>
            <Button onClick={() => setRemoving(undefined)}>{t('ui.cancel')}</Button>
            <Button
              variant="danger"
              disabled={remove.pending}
              onClick={() =>
                removing &&
                void remove
                  .run(() => (removing === 'guests' ? removeGuestsOf(guests) : removing.guest ? removeGuestsOf([removing]) : removeMember(batch.id, removing.uid)))
                  .then((r) => r.ok && setRemoving(undefined))
              }
            >
              {t('batch.removeConfirm')}
            </Button>
          </>
        }
      >
        <p>{removing === 'guests' || (removing && removing.guest) ? t('guest.removeText') : t('batch.removeText')}</p>
        <FormError>{remove.error}</FormError>
      </Dialog>
    </Card>
  );
}
