import type { ComponentType } from 'react';

// The rendered examples a tutorial page can show with "::example <id>", by the module that has
// them (loaded when a page shows one). A test checks that both lists match.

const MODULES = {
  quizzes: () => import('./quizzes'),
  live: () => import('./live'),
  practice: () => import('./practice'),
  instructors: () => import('./instructors'),
  tasks: () => import('./tasks'),
};
export type ExampleModule = keyof typeof MODULES;

export const EXAMPLES: Record<string, ExampleModule> = {
  'quiz-question': 'quizzes',
  'quiz-feedback': 'quizzes',
  'quiz-types': 'quizzes',
  'quiz-report': 'quizzes',
  'quiz-source': 'quizzes',
  'quiz-calibration': 'quizzes',
  'question-stats': 'quizzes',
  'live-chart': 'live',
  'live-leaderboard': 'live',
  'team-scores': 'live',
  'quiz-board': 'live',
  'race-track': 'live',
  'race-tug': 'live',
  boss: 'live',
  'bingo-card': 'live',
  'today-stats': 'practice',
  badges: 'practice',
  'flashcard-front': 'practice',
  'flashcard-back': 'practice',
  'warmup-task': 'practice',
  'schema-diagram': 'practice',
  'weak-topics': 'instructors',
  'dashboard-legend': 'instructors',
  report: 'instructors',
  'task-list': 'tasks',
  'task-rating': 'tasks',
};

export const EXAMPLE_MODULES = Object.keys(MODULES) as ExampleModule[];

export async function loadExamples(module: ExampleModule): Promise<Record<string, ComponentType>> {
  return (await MODULES[module]()).examples;
}
