import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useContentAccess, visibleEntries } from '../../catalog/access';
import { useCatalog } from '../../catalog/useCatalog';
import type { Catalog } from '../../content/schema';
import { useProgressSummary } from '../../data/progress';
import { useSession } from '../../data/session';
import { Celebration } from '../../ui/Celebration';
import { toCelebrate } from './celebration';
import { BADGE_ICONS, badgeText, useEarnedBadges, useGamificationShown } from './game';
import styles from './Game.module.css';

// A badge earned while practising, celebrated wherever the student is (docs/plan/20-badge-celebration.md).
// Loaded lazily by the home section's banner once someone is signed in.

export default function BadgeCelebration() {
  const { t, i18n } = useTranslation();
  const session = useSession();
  const guest = session.status === 'signedIn' && !!session.guest;
  const catalog = useCatalog();
  const access = useContentAccess();
  const { loaded, summary } = useProgressSummary();
  const [shown] = useGamificationShown();
  const ready = loaded && catalog.status === 'ready' && !access.loading;
  const entries = useMemo(() => (catalog.status === 'ready' ? visibleEntries(catalog.catalog, access) : []), [catalog, access]);
  const badges = catalog.status === 'ready' ? catalog.catalog.badges : NO_BADGES;
  const earned = useEarnedBadges(catalog.status === 'ready' ? catalog.catalog : EMPTY_CATALOG, summary, ready, entries);

  const before = useRef<Set<string>>(undefined);
  const celebrated = useRef(new Set<string>());
  const [queue, setQueue] = useState<string[]>([]);
  const earnedIds = Object.keys(earned).sort().join(',');
  useEffect(() => {
    if (!ready) return;
    before.current ??= new Set(Object.keys(summary.game.badges));
    const ids = toCelebrate(earnedIds ? earnedIds.split(',') : [], before.current, celebrated.current);
    if (!ids.length) return;
    ids.forEach((id) => celebrated.current.add(id));
    setQueue((q) => [...q, ...ids]);
    // summary.game.badges is read only once, for what was stored before.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, earnedIds]);

  const next = useCallback(() => setQueue((q) => q.slice(1)), []);
  const badge = badges.find((b) => b.id === queue[0]);
  if (!shown || !badge) return null;
  const Icon = BADGE_ICONS[badge.icon];
  const { name, description } = badgeText(badge, i18n.language);
  return (
    <Celebration key={badge.id} icon={<Icon size={28} />} kicker={t('game.badgeEarned')} title={name} onClose={next}>
      <span className={styles.muted}>{description}</span>
      {!guest && (
        <Link to="/account/profile" className={styles.celebrationLink} onClick={next}>
          {t('game.allBadges')}
        </Link>
      )}
    </Celebration>
  );
}

const NO_BADGES: never[] = [];
const EMPTY_CATALOG: Catalog = { version: '', defaultLanguage: 'en', courses: [], topics: [], sets: [], datasets: [], badges: [], deleted: [], entries: [] };
