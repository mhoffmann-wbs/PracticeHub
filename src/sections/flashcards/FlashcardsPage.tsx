import { Download, FileUp, GitPullRequest, GraduationCap, Pencil, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { InstructorOnly } from '../../app/RequireInstructor';
import { usePageTitle } from '../../app/usePageTitle';
import { useContentAccess, visibleEntries } from '../../catalog/access';
import { AssignedStrip } from '../../catalog/AssignedStrip';
import { CatalogBrowser } from '../../catalog/CatalogBrowser';
import { compareEntries } from '../../catalog/search';
import { WithCatalog } from '../../catalog/WithCatalog';
import { cardCount } from '../../content/cards/model';
import { Button, IconButton } from '../../ui/Button';
import { useConfirm } from '../../ui/Confirm';
import { EmptyState } from '../../ui/EmptyState';
import { downloadPack } from './download';
import { deleteMyPack, loadMyPacks } from './local';
import styles from './Flashcards.module.css';

const TABS = ['library', 'mine'] as const;
type Tab = (typeof TABS)[number];
const CARD_TYPES = ['cards'];

export function FlashcardsPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  usePageTitle(t('nav.flashcards'));
  const [params, setParams] = useSearchParams();
  const access = useContentAccess();
  const tab: Tab = params.get('tab') === 'mine' ? 'mine' : 'library';

  return (
    <>
      <h1>{t('nav.flashcards')}</h1>
      <div role="tablist" aria-label={t('nav.flashcards')} className="tabs">
        {TABS.map((id) => (
          <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => setParams(id === 'library' ? {} : { tab: id }, { replace: true })}>
            {t(`cards.tab.${id}`)}
          </button>
        ))}
      </div>
      <div role="tabpanel" className="tabPanel">
        {tab === 'library' && (
          <>
            <InstructorOnly>
              <div className={styles.toolbar}>
                <Button icon={<GitPullRequest size={18} />} onClick={() => navigate('/flashcards/repo/new')}>
                  {t('cards.newLibraryPack')}
                </Button>
                <Button icon={<FileUp size={18} />} onClick={() => navigate('/flashcards/import')}>
                  {t('cards.import')}
                </Button>
              </div>
            </InstructorOnly>
            <AssignedStrip types={CARD_TYPES} />
            <WithCatalog>
              {(catalog) => <CatalogBrowser catalog={catalog} entries={visibleEntries(catalog, access).filter((e) => e.type === 'cards')} sort={compareEntries} />}
            </WithCatalog>
          </>
        )}
        {tab === 'mine' && <MyPacks />}
      </div>
    </>
  );
}

function MyPacks() {
  const { t } = useTranslation();
  const confirm = useConfirm();
  const navigate = useNavigate();
  const [packs, setPacks] = useState(loadMyPacks);
  return (
    <>
      <p className={styles.muted}>{t('cards.mineIntro')}</p>
      <div className={styles.toolbar}>
        <Button variant="primary" icon={<FileUp size={18} />} onClick={() => navigate('/flashcards/import')}>
          {t('cards.import')}
        </Button>
        <Button icon={<Plus size={18} />} onClick={() => navigate('/flashcards/mine/new')}>
          {t('cards.newPack')}
        </Button>
      </div>
      {packs.length === 0 ? (
        <EmptyState title={t('cards.mineEmpty')}>
          <p>{t('cards.mineEmptyHint')}</p>
        </EmptyState>
      ) : (
        <ul className={styles.list}>
          {packs.map(({ id, pack }) => (
            <li key={id}>
              <span className={styles.grow}>
                <Link to={`/flashcards/mine/${id}`}>{pack.meta.title}</Link>
                <span className={styles.muted}> · {t('cards.cardCount', { count: cardCount(pack) })}</span>
              </span>
              <span className={styles.rowActions}>
                <IconButton label={t('cards.studyPack')} icon={<GraduationCap size={18} />} onClick={() => navigate(`/flashcards/mine/${id}`)} />
                <IconButton label={t('quiz.edit')} icon={<Pencil size={18} />} onClick={() => navigate(`/flashcards/mine/${id}/edit`)} />
                <IconButton label={t('cards.download')} icon={<Download size={18} />} onClick={() => void downloadPack(pack)} />
                <IconButton
                  label={t('quiz.delete')}
                  icon={<Trash2 size={18} />}
                  onClick={async () => {
                    if (!(await confirm(t('cards.confirmDelete', { title: pack.meta.title }), { confirmLabel: t('ui.delete'), danger: true }))) return;
                    deleteMyPack(id);
                    setPacks(loadMyPacks());
                  }}
                />
              </span>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
