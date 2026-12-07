import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import type { ItemQuestion, KeyEntry, QuizItem, QuizKey } from '../../../content/quiz/model';
import { parseQuiz } from '../../../content/quiz/parse';
import { splitQuiz } from '../../../content/quiz/split';
import type { Team } from '../../../content/quiz/teams';
import type { LiveSession } from '../../../data/liveModel';
import type { Language } from '../../../i18n';

// Demo data for the tutorials' rendered examples. The quiz is written in the quiz file format
// (content/README.md) and parsed like any other, so the examples follow format changes.

export const DEMO_QUIZ: Record<Language, string> = {
  en: `---
id: guide-demo
title: SQL basics
courses: [data-analytics]
topics: [sql]
---

## Which clause filters rows before they are grouped? {#q-g01 .single}
- [x] \`WHERE\`
- [ ] \`HAVING\`
- [ ] \`ORDER BY\`

> \`WHERE\` filters rows; \`HAVING\` filters groups after aggregation.

## Which of these are aggregate functions? {#q-g02 .multi}
- [x] \`COUNT\`
- [x] \`AVG\`
- [ ] \`LIKE\`

## How confident do you feel with joins? {#q-g03 .scale min=1 max=5 low="Not at all" high=Very}

## Put the clauses in the order they are written {#q-g04 .rank}
1. \`SELECT\`
2. \`FROM\`
3. \`WHERE\`
4. \`GROUP BY\`

## Which keyword removes duplicate rows? {#q-g05 .text}
accept: DISTINCT

## How many rows does \`SELECT 1 UNION SELECT 1\` return? {#q-g06 .number}
answer: 1

## One word you think of with databases {#q-g07 .wordcloud max=3}
`,
  de: `---
id: guide-demo
title: SQL-Grundlagen
courses: [data-analytics]
topics: [sql]
lang: de
---

## Welche Klausel filtert Zeilen, bevor sie gruppiert werden? {#q-g01 .single}
- [x] \`WHERE\`
- [ ] \`HAVING\`
- [ ] \`ORDER BY\`

> \`WHERE\` filtert Zeilen; \`HAVING\` filtert Gruppen nach der Aggregation.

## Welche davon sind Aggregatfunktionen? {#q-g02 .multi}
- [x] \`COUNT\`
- [x] \`AVG\`
- [ ] \`LIKE\`

## Wie sicher fühlst du dich mit Joins? {#q-g03 .scale min=1 max=5 low="Gar nicht" high=Sehr}

## Bring die Klauseln in die Reihenfolge, in der man sie schreibt {#q-g04 .rank}
1. \`SELECT\`
2. \`FROM\`
3. \`WHERE\`
4. \`GROUP BY\`

## Welches Schlüsselwort entfernt doppelte Zeilen? {#q-g05 .text}
accept: DISTINCT

## Wie viele Zeilen liefert \`SELECT 1 UNION SELECT 1\`? {#q-g06 .number}
answer: 1

## Ein Wort, an das du bei Datenbanken denkst {#q-g07 .wordcloud max=3}
`,
};

export interface Demo {
  lang: Language;
  /** Picks the text in the current language. */
  l: (texts: Record<Language, string>) => string;
  item: QuizItem;
  key: QuizKey;
  /** A question of the demo quiz by its number (1 = q-g01). */
  question: (n: number) => ItemQuestion;
  keyOf: (n: number) => KeyEntry | undefined;
}

function makeDemo(lang: Language): Demo {
  const { quiz, issues } = parseQuiz(DEMO_QUIZ[lang], `quizzes/guide-demo.md`);
  if (!quiz) throw new Error(`Demo quiz: ${issues.map((i) => i.message).join('; ')}`);
  const { item, key } = splitQuiz(quiz, lang);
  const id = (n: number) => `q-g0${n}`;
  return {
    lang,
    l: (texts) => texts[lang],
    item,
    key,
    question: (n) => item.questions.find((q) => q.id === id(n))!,
    keyOf: (n) => key.questions[id(n)],
  };
}

export function useDemo(): Demo {
  const { i18n } = useTranslation();
  const lang: Language = i18n.language === 'de' ? 'de' : 'en';
  return useMemo(() => makeDemo(lang), [lang]);
}

export const TEAMS: Team[] = [
  { id: 't1', name: 'Pandas', color: 'blue' },
  { id: 't2', name: 'Lambdas', color: 'orange' },
  { id: 't3', name: 'Kernels', color: 'green' },
];

export const NAMES = ['Aylin', 'Ben', 'Chiara', 'Dmitri', 'Emma', 'Farid', 'Greta', 'Hiro'];

/** A live session as the host's browser would have written it, with the game state given. */
export function demoSession(demo: Demo, patch: Partial<LiveSession> = {}, game: Partial<LiveSession['game']> = {}): LiveSession {
  return {
    id: 'guide-demo',
    contentKey: demo.item.key,
    title: demo.item.title,
    batchIds: ['DS-2026-09'],
    hostUid: 'host',
    createdAt: null,
    settings: { resultsMode: 'each', leaderboard: true, speedPoints: true, timePerQuestion: 30, qna: true, reactions: true },
    questionIds: demo.item.questions.map((q) => q.id),
    phase: 'revealed',
    questionIndex: 0,
    questionId: 'q-g01',
    questionOpenedAt: null,
    questionTimeSec: 30,
    endedAt: null,
    avSecret: null,
    avHosts: [],
    public: false,
    avOff: false,
    removed: [],
    teams: TEAMS,
    teamOf: {},
    game: { scores: {}, rounds: {}, ...game },
    ...patch,
  };
}
