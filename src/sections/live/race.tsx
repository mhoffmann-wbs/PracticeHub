import { Bike, Car, Flag, Rocket, Sailboat, type LucideIcon } from 'lucide-react';
import type { CSSProperties } from 'react';
import { useTranslation } from 'react-i18next';
import { ropeOf } from '../../content/quiz/race';
import type { LiveSession } from '../../data/liveModel';
import { teamColor } from './teams';
import styles from './Live.module.css';

// The team race on the projector, the phones and the results page (docs/plan/30-team-race.md).

const RUNNERS: LucideIcon[] = [Rocket, Bike, Car, Sailboat];

const format = (n: number, lang: string) => n.toLocaleString(lang, { maximumFractionDigits: 1 });

/** The race: lanes to the finish line, or a rope between two teams; with the distances in words. */
export function RaceView({ session: s, highlight, large = false }: { session: LiveSession; highlight?: string; large?: boolean }) {
  const { t, i18n } = useTranslation();
  const race = s.game.race;
  if (!race || !s.teams.length) return null;
  const winner = s.teams.find((team) => team.id === race.winner);

  if (race.look === 'tug') {
    const [left, right] = s.teams;
    if (!left || !right) return null;
    const rope = ropeOf(race, s.teams);
    const offset = Math.max(-1, Math.min(1, rope / race.length));
    const towards = rope > 0 ? left : rope < 0 ? right : undefined;
    return (
      <figure className={styles.race} data-large={large || undefined} aria-label={t('race.title')}>
        {winner && <p className={styles.bigText}>{t('race.pulledOver', { team: winner.name })}</p>}
        <div className={styles.tug} aria-hidden="true">
          <span className={styles.tugSide} style={{ '--team': teamColor(left) } as CSSProperties}>
            {left.name}
          </span>
          <div className={styles.rope}>
            <span className={styles.knot} style={{ left: `${50 - offset * 50}%` }} />
          </div>
          <span className={styles.tugSide} style={{ '--team': teamColor(right) } as CSSProperties}>
            {right.name}
          </span>
        </div>
        <figcaption className={styles.muted}>
          {towards ? t('race.knotTowards', { team: towards.name, distance: format(Math.abs(rope), i18n.language), length: race.length }) : t('race.knotMiddle', { length: race.length })}
        </figcaption>
      </figure>
    );
  }

  return (
    <figure className={styles.race} data-large={large || undefined} aria-label={t('race.title')}>
      {winner && <p className={styles.bigText}>{t('race.crossed', { team: winner.name })}</p>}
      <ul className={styles.lanes}>
        {s.teams.map((team, i) => {
          const Runner = RUNNERS[i % RUNNERS.length]!;
          const position = race.positions[team.id] ?? 0;
          return (
            <li key={team.id} style={{ '--team': teamColor(team) } as CSSProperties} data-mine={team.id === highlight || undefined}>
              <span className={styles.laneName}>{team.name}</span>
              <span className={styles.lane} aria-hidden="true">
                <span className={styles.runner} style={{ left: `${Math.min(1, position / race.length) * 100}%` }}>
                  <Runner size={large ? 28 : 20} />
                </span>
                <Flag size={large ? 24 : 16} className={styles.finish} />
              </span>
              <span className={styles.laneDistance}>{t('race.distance', { distance: format(position, i18n.language), length: race.length })}</span>
            </li>
          );
        })}
      </ul>
    </figure>
  );
}
