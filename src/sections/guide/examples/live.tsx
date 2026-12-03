import type { ComponentType } from 'react';
import { BingoCard } from '../../live/bingo';
import { BoardGrid } from '../../live/board';
import { BossView } from '../../live/boss';
import { LiveChart } from '../../live/LiveChart';
import { Leaderboard } from '../../live/parts';
import { RaceView } from '../../live/race';
import { TeamScores } from '../../live/teams';
import { demoSession, NAMES, TEAMS, useDemo } from './demo';

// Examples of live quizzes and their game modes, drawn by the components the projector and the
// phones use.

function LiveChartExample() {
  const demo = useDemo();
  const question = demo.question(1);
  const ids = question.type === 'single' ? question.options.map((o) => o.id) : [];
  return (
    <LiveChart
      question={question}
      result={{ stats: { answered: 14, correct: 10, options: { [ids[0]!]: 10, [ids[1]!]: 3, [ids[2]!]: 1 } }, key: demo.keyOf(1) ?? null, participants: 15, leaderboard: null, updatedAt: null }}
    />
  );
}

function LiveLeaderboard() {
  const points = [4820, 4310, 3990, 3200, 2875, 2410];
  return <Leaderboard podium entries={points.map((p, i) => ({ name: NAMES[i]!, points: p, rank: i + 1, guest: i === 4 }))} />;
}

function TeamScoresExample() {
  const demo = useDemo();
  return <TeamScores session={demoSession(demo, {}, { scores: { t1: 3000, t2: 2000, t3: 2000 } })} highlight="t2" />;
}

function QuizBoard() {
  const demo = useDemo();
  const session = demoSession(demo, { teams: TEAMS.slice(0, 2) });
  const column = (name: string, from: number) => ({ name, tiles: [0, 1, 2].map((i) => `q-b${from + i}`) });
  const board = {
    columns: [column('SQL', 0), column('Python', 3), column(demo.l({ en: 'Statistics', de: 'Statistik' }), 6)],
    values: [100, 200, 300],
    wager: ['q-b5'],
    final: null,
    taken: {
      'q-b0': { team: 't1', correct: true, points: 100 },
      'q-b3': { team: 't2', correct: false, points: -100, steal: { team: 't1', correct: true, points: 100 } },
      'q-b6': { team: 't2', correct: true, points: 100 },
    },
    tile: null,
  };
  return <BoardGrid session={session} board={board} />;
}

function RaceTrack() {
  const demo = useDemo();
  const session = demoSession(demo, {}, { race: { look: 'track', length: 10, positions: { t1: 6.5, t2: 4, t3: 7.5 }, gains: {}, winner: null } });
  return <RaceView session={session} highlight="t1" />;
}

function RaceTug() {
  const demo = useDemo();
  const session = demoSession(demo, { teams: TEAMS.slice(0, 2) }, { race: { look: 'tug', length: 6, positions: { t1: 5, t2: 3 }, gains: {}, winner: null } });
  return <RaceView session={session} />;
}

function Boss() {
  const demo = useDemo();
  const session = demoSession(
    demo,
    { teams: [] },
    {
      boss: {
        monster: 'hydra',
        hp: 5200,
        maxHp: 8000,
        hearts: 2,
        maxHearts: 3,
        rounds: { 'q-g01': { damage: 1400, heal: 0, heart: false, right: 10, answered: 14 } },
        dealt: { me: 380 },
        result: null,
      },
    },
  );
  return <BossView session={session} uid="me" />;
}

function Bingo() {
  const cells = ['WHERE', 'HAVING', 'COUNT', 'JOIN', 'DISTINCT', '1', 'AVG', 'LIMIT', 'GROUP BY', 'NULL', '2', 'ORDER BY', 'LIKE', 'SUM', '0', 'UNION'];
  return <BingoCard cells={cells} marked={[0, 4, 5, 9]} onTap={() => undefined} />;
}

export const examples: Record<string, ComponentType> = {
  'live-chart': LiveChartExample,
  'live-leaderboard': LiveLeaderboard,
  'team-scores': TeamScoresExample,
  'quiz-board': QuizBoard,
  'race-track': RaceTrack,
  'race-tug': RaceTug,
  boss: Boss,
  'bingo-card': Bingo,
};
