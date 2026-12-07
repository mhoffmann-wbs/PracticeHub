import { Award, BookOpen, Code, Flame, GraduationCap, Layers, Lock, Medal, Radio, Star, Target, Trophy, Zap, type LucideIcon } from 'lucide-react';
import { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { useTranslation } from 'react-i18next';
import { z } from 'zod';
import { isTracked } from '../../app/section';
import { useContentTypes } from '../../app/SectionsContext';
import type { Badge } from '../../content/badgeSchema';
import type { Catalog, CatalogEntry } from '../../content/schema';
import { useContentAccess, visibleEntries } from '../../catalog/access';
import { useCatalog } from '../../catalog/useCatalog';
import { DAILY_ITEM_CAP, localDay, newlyEarned, streakOf, xpToday } from '../../data/gameModel';
import { saveBadges, useProgressSummary } from '../../data/progress';
import type { Summary } from '../../data/progressSchemas';
import { useSession } from '../../data/session';
import { readStored, writeStored } from '../../lib/storage';
import { formatDate } from '../../catalog/assignmentText';
import { Card } from '../../ui/Card';
import { Checkbox } from '../../ui/Field';
import { Skeleton } from '../../ui/Skeleton';
import styles from './Game.module.css';

// Streaks, XP and badges on the Today page and the profile (docs/plan/13-today-gamification.md).

// ---- Showing it at all: a setting per browser ----

const SHOW_KEY = 'gamification';
const showListeners = new Set<() => void>();

/** Whether the student wants streaks, XP and badges shown (on by default). */
export function useGamificationShown(): [boolean, (show: boolean) => void] {
  const shown = useSyncExternalStore(
    (l) => {
      showListeners.add(l);
      return () => showListeners.delete(l);
    },
    () => readStored(SHOW_KEY, z.boolean()) ?? true,
  );
  return [
    shown,
    (show) => {
      writeStored(SHOW_KEY, show);
      showListeners.forEach((l) => l());
    },
  ];
}

// ---- Badges ----

export const BADGE_ICONS: Record<Badge['icon'], LucideIcon> = {
  award: Award,
  trophy: Trophy,
  medal: Medal,
  star: Star,
  flame: Flame,
  zap: Zap,
  radio: Radio,
  layers: Layers,
  code: Code,
  target: Target,
  'book-open': BookOpen,
  'graduation-cap': GraduationCap,
};

// Badges being saved, by uid and id: the Today page, the profile and the celebration all notice a
// new badge, and it is saved once.
const savedBadges = new Set<string>();

/**
 * The badges the student has earned, by id with the time: those stored, and those whose rule is
 * met now, which are stored the first time they are seen.
 */
export function useEarnedBadges(catalog: Catalog, summary: Summary, loaded: boolean, entries: readonly CatalogEntry[]): Record<string, number> {
  const session = useSession();
  const uid = session.status === 'signedIn' ? session.user.uid : undefined;
  const [now] = useState(() => Date.now());
  const contentTypes = useContentTypes();
  const fresh = useMemo(() => {
    if (!loaded) return [];
    // Only practice counts (not material, for example).
    const items = Object.fromEntries(Object.entries(summary.items).filter(([, i]) => isTracked(contentTypes, i.type)));
    const tracked = entries.filter((e) => isTracked(contentTypes, e.type));
    return newlyEarned(catalog.badges, { game: summary.game, items, entries: tracked, today: localDay(now) });
  }, [loaded, catalog.badges, summary, entries, now, contentTypes]);
  // Each badge is saved once; a failed save is tried again on the next change.
  const pending = fresh.join(',');
  useEffect(() => {
    if (!uid || !pending) return;
    const ids = pending.split(',').filter((id) => !savedBadges.has(`${uid}/${id}`));
    if (!ids.length) return;
    ids.forEach((id) => savedBadges.add(`${uid}/${id}`));
    void saveBadges(uid, ids).catch(() => ids.forEach((id) => savedBadges.delete(`${uid}/${id}`)));
  }, [uid, pending]);
  return useMemo(() => ({ ...Object.fromEntries(fresh.map((id) => [id, now])), ...summary.game.badges }), [fresh, summary.game.badges, now]);
}

export const badgeText = (badge: Badge, language: string) => (language === 'de' ? { name: badge.name.de, description: badge.description.de } : { name: badge.name.en, description: badge.description.en });

/** Every badge, earned ones first (newest first), then the locked ones. */
export function BadgeList({ badges, earned }: { badges: readonly Badge[]; earned: Readonly<Record<string, number>> }) {
  const { t, i18n } = useTranslation();
  const sorted = [...badges].sort((a, b) => (earned[b.id] ?? -1) - (earned[a.id] ?? -1));
  if (!badges.length) return <p className={styles.muted}>{t('game.noBadges')}</p>;
  return (
    <ul className={styles.badges}>
      {sorted.map((badge) => {
        const Icon = BADGE_ICONS[badge.icon];
        const at = earned[badge.id];
        const { name, description } = badgeText(badge, i18n.language);
        return (
          <li key={badge.id} className={styles.badge} data-earned={at !== undefined || undefined}>
            <span className={styles.badgeIcon} aria-hidden="true">
              {at !== undefined ? <Icon size={22} /> : <Lock size={18} />}
            </span>
            <span className={styles.badgeText}>
              <strong>{name}</strong>
              <span className={styles.muted}>{description}</span>
              <span className={styles.muted}>{at !== undefined ? t('game.earnedOn', { date: formatDate(at, i18n.language) }) : t('game.locked')}</span>
            </span>
          </li>
        );
      })}
    </ul>
  );
}

/** Badges earned in the last three days, for a "new badge" note. */
export const recentBadges = (badges: readonly Badge[], earned: Readonly<Record<string, number>>, now: number) =>
  badges.filter((b) => (earned[b.id] ?? 0) > now - 3 * 86_400_000).sort((a, b) => earned[b.id]! - earned[a.id]!);

/** Streak, XP today and in all, and the number of badges. */
export function GameStats({ summary, badges, earned, now }: { summary: Summary; badges: readonly Badge[]; earned: Readonly<Record<string, number>>; now: number }) {
  const { t, i18n } = useTranslation();
  const today = localDay(now);
  const { current, frozen } = streakOf(summary.game.days, today);
  const practisedToday = summary.game.days.includes(today);
  const fresh = recentBadges(badges, earned, now);
  return (
    <div className={styles.stats}>
      <dl className={styles.statList}>
        <div className={styles.stat} data-active={practisedToday || undefined}>
          <dt>{t('game.streak')}</dt>
          <dd>
            <Flame size={20} aria-hidden="true" className={styles.flame} /> {t('game.days', { count: current })}
          </dd>
        </div>
        <div className={styles.stat}>
          <dt>{t('game.xpToday')}</dt>
          <dd>
            <Zap size={20} aria-hidden="true" className={styles.zap} /> {xpToday(summary.game, today)}
          </dd>
        </div>
        <div className={styles.stat}>
          <dt>{t('game.xpTotal')}</dt>
          <dd>{summary.game.xp}</dd>
        </div>
        <div className={styles.stat}>
          <dt>{t('game.badges')}</dt>
          <dd>
            {badges.filter((b) => b.id in earned).length} / {badges.length}
          </dd>
        </div>
      </dl>
      <p className={styles.muted}>
        {practisedToday ? t('game.practisedToday') : current ? t('game.keepStreak') : t('game.startStreak')}
        {frozen.length > 0 && ` ${t('game.frozen', { date: formatDate(new Date(`${frozen[0]}T12:00`).getTime(), i18n.language) })}`}
        {summary.game.best > current && ` ${t('game.bestStreak', { count: summary.game.best })}`}
      </p>
      {fresh.length > 0 && (
        <p className={styles.newBadge} role="status">
          <Award size={18} aria-hidden="true" /> {t('game.newBadge', { names: fresh.map((b) => badgeText(b, i18n.language).name).join(', ') })}
        </p>
      )}
    </div>
  );
}

/** The profile's card: the setting, and when shown, streak, XP and every badge. */
export function GameCard() {
  const { t } = useTranslation();
  const [shown, setShown] = useGamificationShown();
  const catalog = useCatalog();
  const access = useContentAccess();
  const { loaded, summary } = useProgressSummary();
  const [now] = useState(() => Date.now());
  const ready = catalog.status === 'ready' && !access.loading;
  const entries = useMemo(() => (catalog.status === 'ready' ? visibleEntries(catalog.catalog, access) : []), [catalog, access]);
  const badges = catalog.status === 'ready' ? catalog.catalog.badges : [];
  const earned = useEarnedBadges(catalog.status === 'ready' ? catalog.catalog : EMPTY_CATALOG, summary, loaded && ready, entries);
  return (
    <Card as="section" aria-labelledby="game-title">
      <h2 id="game-title">{t('game.title')}</h2>
      <Checkbox checked={shown} onChange={(e) => setShown(e.target.checked)} label={t('game.show')} />
      <p className={styles.muted}>{t('game.showHint')}</p>
      {shown &&
        (!loaded || !ready ? (
          <Skeleton lines={4} />
        ) : (
          <>
            <GameStats summary={summary} badges={badges} earned={earned} now={now} />
            <BadgeList badges={badges} earned={earned} />
            <p className={styles.muted}>{t('game.rules', { cap: DAILY_ITEM_CAP })}</p>
          </>
        ))}
      <p className={styles.muted}>{t('game.honesty')}</p>
    </Card>
  );
}

const EMPTY_CATALOG: Catalog = { version: '', defaultLanguage: 'en', courses: [], topics: [], sets: [], datasets: [], badges: [], deleted: [], entries: [] };
