import { Heart, HeartCrack, Sparkles, Swords } from 'lucide-react';
import type { CSSProperties, ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import type { BossState, Monster } from '../../content/quiz/boss';
import type { LiveSession } from '../../data/liveModel';
import styles from './Live.module.css';

// The boss fight's views (docs/plan/31-boss-fight.md): the monster with its hit points and the
// class's hearts, the last round's effect, victory or defeat. The monsters are drawn here as SVG
// in the theme's colours and animated with CSS (idle, hit, heal, defeated).

/** Each monster's body; eyes and mouths are shared. Coloured by `--monster` (a course colour). */
const BODIES: Record<Monster, { color: string; body: ReactNode }> = {
  // Three-headed: too many features, too little data.
  hydra: {
    color: 'var(--course-data-science)',
    body: (
      <>
        <path d="M40 150 C40 100 160 100 160 150 Z" />
        <path d="M60 115 C40 80 45 55 60 45 C75 55 80 80 75 112" />
        <path d="M100 108 C95 70 95 40 100 25 C105 40 105 70 100 108" />
        <path d="M140 115 C160 80 155 55 140 45 C125 55 120 80 125 112" />
        <circle cx="60" cy="48" r="16" />
        <circle cx="100" cy="28" r="18" />
        <circle cx="140" cy="48" r="16" />
      </>
    ),
  },
  // Small, toothy, hides in empty fields.
  gremlin: {
    color: 'var(--course-data-analytics)',
    body: (
      <>
        <path d="M45 40 L70 75 L60 80 Z" />
        <path d="M155 40 L130 75 L140 80 Z" />
        <ellipse cx="100" cy="105" rx="58" ry="52" />
        <rect x="75" y="148" width="14" height="14" rx="4" />
        <rect x="111" y="148" width="14" height="14" rx="4" />
      </>
    ),
  },
  // Tentacles everywhere, each with a running bill.
  kraken: {
    color: 'var(--course-cloud-computing)',
    body: (
      <>
        <ellipse cx="100" cy="70" rx="55" ry="48" />
        {[40, 65, 90, 115, 140, 160].map((x, i) => (
          <path key={x} d={`M${x} 105 C${x - 10} 130 ${x + 12} 145 ${x + (i % 2 ? 8 : -8)} 165`} strokeWidth="12" stroke="var(--monster)" fill="none" strokeLinecap="round" />
        ))}
      </>
    ),
  },
  // Blocky, made of bugs.
  golem: {
    color: 'var(--course-cloud-engineering)',
    body: (
      <>
        <rect x="55" y="25" width="90" height="60" rx="10" />
        <rect x="40" y="85" width="120" height="70" rx="12" />
        <rect x="20" y="90" width="22" height="50" rx="8" />
        <rect x="158" y="90" width="22" height="50" rx="8" />
      </>
    ),
  },
};

/** Where each monster's eyes are. */
const EYES: Record<Monster, [number, number][]> = {
  hydra: [
    [94, 25],
    [106, 25],
  ],
  gremlin: [
    [82, 95],
    [118, 95],
  ],
  kraken: [
    [82, 62],
    [118, 62],
  ],
  golem: [
    [82, 52],
    [118, 52],
  ],
};

function MonsterArt({ monster, state }: { monster: Monster; state: 'idle' | 'hit' | 'heal' | 'defeated' | 'victory' }) {
  const { body, color } = BODIES[monster];
  return (
    <svg viewBox="0 0 200 180" className={styles.monster} data-state={state} style={{ '--monster': color } as CSSProperties} aria-hidden="true">
      <g className={styles.monsterBody}>
        {body}
        {EYES[monster].map(([x, y]) => (
          <g key={x}>
            <circle cx={x} cy={y} r="8" className={styles.monsterEye} />
            <circle cx={x + 1} cy={y + 1} r="4" className={styles.monsterPupil} />
          </g>
        ))}
      </g>
    </svg>
  );
}

/** The monster's state to animate after the last round. */
function lastEffect(boss: BossState, questionId: string | null): 'idle' | 'hit' | 'heal' | 'defeated' | 'victory' {
  if (boss.result === 'won') return 'defeated';
  if (boss.result === 'lost') return 'victory';
  const round = questionId ? boss.rounds[questionId] : undefined;
  if (!round) return 'idle';
  return round.heal > 0 ? 'heal' : round.damage > 0 ? 'hit' : 'idle';
}

/** The boss with its hit points and the class's hearts; after a question, what it did. */
export function BossView({ session: s, uid, large = false }: { session: LiveSession; uid?: string; large?: boolean }) {
  const { t, i18n } = useTranslation();
  const boss = s.game.boss;
  if (!boss) return null;
  const name = t(`boss.monsters.${boss.monster}`);
  const round = s.questionId && s.phase === 'revealed' ? boss.rounds[s.questionId] : undefined;
  const n = (v: number) => v.toLocaleString(i18n.language);
  const effect = s.phase === 'revealed' || s.phase === 'final' || s.phase === 'ended' ? lastEffect(boss, s.questionId) : 'idle';
  return (
    <figure className={styles.boss} data-large={large || undefined} aria-label={name}>
      <div className={styles.bossTop}>
        {/* A new key restarts the animation for each round. */}
        <MonsterArt key={`${s.questionId}-${s.phase}`} monster={boss.monster} state={effect} />
        <div className={styles.bossStats}>
          <strong>{name}</strong>
          <div className={styles.hpBar} role="meter" aria-label={t('boss.hp')} aria-valuemin={0} aria-valuemax={boss.maxHp} aria-valuenow={boss.hp}>
            <span style={{ width: `${(boss.hp / boss.maxHp) * 100}%` }} />
          </div>
          <span className={styles.muted}>{t('boss.hpOf', { hp: n(boss.hp), max: n(boss.maxHp) })}</span>
          <span className={styles.hearts} aria-label={t('boss.hearts', { count: boss.hearts, max: boss.maxHearts })} role="img">
            {Array.from({ length: boss.maxHearts }, (_, i) => (i < boss.hearts ? <Heart key={i} size={20} className={styles.heartFull} /> : <HeartCrack key={i} size={20} className={styles.heartLost} />))}
          </span>
        </div>
      </div>
      {round && !boss.result && (
        <p className={styles.bossRound} role="status">
          <Swords size={18} aria-hidden="true" /> {t('boss.roundDamage', { damage: n(round.damage), right: round.right, answered: round.answered })}
          {round.heal > 0 && (
            <>
              {' · '}
              <Sparkles size={18} aria-hidden="true" /> {t('boss.healed', { heal: n(round.heal) })}
            </>
          )}
          {round.heart && <> · {t('boss.heartLost')}</>}
        </p>
      )}
      {boss.result && <p className={styles.bigText}>{boss.result === 'won' ? t('boss.won', { name }) : t('boss.lost', { name })}</p>}
      {uid !== undefined && <p className={styles.muted}>{t('boss.yourHits', { damage: n(boss.dealt[uid] ?? 0) })}</p>}
    </figure>
  );
}
