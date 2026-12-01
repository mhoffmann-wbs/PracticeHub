import { devUiSection } from '../sections/dev-ui';
import { flashcardsSection } from '../sections/flashcards';
import { homeSection } from '../sections/home';
import { materialsSection } from '../sections/materials';
import { quizzesSection } from '../sections/quizzes';
import { warmupsSection } from '../sections/warmups';
import type { Section } from './section';

// The section registry: add a section here and it gets its routes and navigation entry.
export const sections: Section[] = [
  homeSection,
  quizzesSection,
  flashcardsSection,
  warmupsSection,
  materialsSection,
  ...(import.meta.env.DEV ? [devUiSection] : []),
];
