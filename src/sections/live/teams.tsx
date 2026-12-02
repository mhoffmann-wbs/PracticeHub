import { Shuffle, Users } from 'lucide-react';
import { useState, type CSSProperties } from 'react';
import { useTranslation } from 'react-i18next';
import { defaultTeams, MAX_TEAMS, MIN_TEAMS, shuffleTeams, teamRanks, type Team } from '../../content/quiz/teams';
import type { LiveSession } from '../../data/liveModel';
import { setTeams } from '../../data/liveSessions';
import type { Participant } from '../../data/schemas';
import { Button } from '../../ui/Button';
import { Input, Select } from '../../ui/Field';
import { PersonName } from '../../ui/PersonName';
import { useAction } from '../../ui/useAction';
import styles from './Live.module.css';

// Teams in live games (docs/plan/27-game-foundation.md): their look, the scores, and the host's
// team setup.

export const teamColor = (team: Pick<Team, 'color'>) => `var(--team-${team.color})`;

/** A team's name with its colour. */
export function TeamTag({ team }: { team: Team }) {
  return (
    <span className={styles.teamTag} style={{ '--team': teamColor(team) } as CSSProperties}>
      {team.name}
    </span>
  );
}

/** Team scores, best first; `highlight` marks the viewer's team. */
export function TeamScores({ session: s, highlight, large = false }: { session: LiveSession; highlight?: string; large?: boolean }) {
  const { t, i18n } = useTranslation();
  const ranks = teamRanks(s.game.scores, s.teams);
  const sorted = [...s.teams].sort((a, b) => ranks[a.id]! - ranks[b.id]! || a.name.localeCompare(b.name));
  return (
    <ol className={styles.teamScores} data-large={large || undefined} aria-label={t('live.teamScores')}>
      {sorted.map((team) => (
        <li key={team.id} style={{ '--team': teamColor(team) } as CSSProperties} data-mine={team.id === highlight || undefined}>
          <span className={styles.teamRank}>{ranks[team.id]}</span>
          <span className={styles.teamName}>{team.name}</span>
          <strong>{(s.game.scores[team.id] ?? 0).toLocaleString(i18n.language)}</strong>
        </li>
      ))}
    </ol>
  );
}

/** The host: number of teams, shuffle, names and who is in which team (also latecomers during the game). */
export function TeamSetup({ session: s, participants, secrets }: { session: LiveSession; participants: readonly Participant[]; secrets: Record<string, string> }) {
  const { t } = useTranslation();
  const { pending, error, run } = useAction();
  const [names, setNames] = useState<Record<string, string>>({});
  const uids = participants.map((p) => p.uid);
  // A tug of war has two sides.
  const maxTeams = s.settings.game?.look === 'tug' ? MIN_TEAMS : MAX_TEAMS;
  const save = (teams: Team[], teamOf: Record<string, string>) => void run(() => setTeams(s, teams, teamOf, secrets));
  const make = (count: number) => {
    const teams = defaultTeams(count).map((team) => s.teams.find((x) => x.id === team.id) ?? team);
    save(teams, shuffleTeams(uids, teams));
  };

  if (!s.teams.length) {
    return (
      <section aria-labelledby="teams-title" className={styles.teamSetup}>
        <h2 id="teams-title">{t('live.teams')}</h2>
        <p className={styles.muted}>{t('live.teamsHint')}</p>
        <div className={styles.hostButtons}>
          {Array.from({ length: maxTeams - MIN_TEAMS + 1 }, (_, i) => MIN_TEAMS + i).map((n) => (
            <Button key={n} icon={<Users size={16} />} disabled={pending || !uids.length} onClick={() => make(n)}>
              {t('live.makeTeams', { count: n })}
            </Button>
          ))}
        </div>
        {error && <p role="alert">{error}</p>}
      </section>
    );
  }

  const rename = (team: Team) => {
    const name = (names[team.id] ?? team.name).trim().slice(0, 30);
    if (!name || name === team.name) return;
    save(
      s.teams.map((x) => (x.id === team.id ? { ...x, name } : x)),
      s.teamOf,
    );
  };

  return (
    <section aria-labelledby="teams-title" className={styles.teamSetup}>
      <h2 id="teams-title">{t('live.teams')}</h2>
      {s.phase === 'lobby' && (
        <div className={styles.hostButtons}>
          <Button icon={<Shuffle size={16} />} disabled={pending} onClick={() => make(s.teams.length)}>
            {t('live.shuffleTeams')}
          </Button>
          <label className={styles.inlineField}>
            {t('live.teamCount')}{' '}
            <Select value={String(s.teams.length)} disabled={pending} onChange={(e) => make(Number(e.target.value))}>
              {Array.from({ length: maxTeams - MIN_TEAMS + 1 }, (_, i) => MIN_TEAMS + i).map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </Select>
          </label>
        </div>
      )}
      <div className={styles.teamGrid}>
        {s.teams.map((team) => (
          <div key={team.id} className={styles.teamBox} style={{ '--team': teamColor(team) } as CSSProperties}>
            <Input
              aria-label={t('live.teamName')}
              value={names[team.id] ?? team.name}
              maxLength={30}
              onChange={(e) => setNames({ ...names, [team.id]: e.target.value })}
              onBlur={() => rename(team)}
              onKeyDown={(e) => e.key === 'Enter' && rename(team)}
            />
            <ul className={styles.teamMembers} aria-label={t('live.membersOf', { team: team.name })}>
              {participants
                .filter((p) => s.teamOf[p.uid] === team.id)
                .map((p) => (
                  <li key={p.uid}>
                    <PersonName name={p.displayName} guest={p.guest} />
                    <Select
                      aria-label={t('live.moveTo', { name: p.displayName })}
                      value={team.id}
                      disabled={pending}
                      onChange={(e) => save(s.teams, { ...s.teamOf, [p.uid]: e.target.value })}
                    >
                      {s.teams.map((x) => (
                        <option key={x.id} value={x.id}>
                          {x.name}
                        </option>
                      ))}
                    </Select>
                  </li>
                ))}
            </ul>
          </div>
        ))}
      </div>
      {error && <p role="alert">{error}</p>}
    </section>
  );
}
