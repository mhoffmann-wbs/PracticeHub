import { accountSection } from '../sections/account';
import { batchesSection } from '../sections/batches';
import { devUiSection } from '../sections/dev-ui';
import { flashcardsSection } from '../sections/flashcards';
import { guideSection } from '../sections/guide';
import { homeSection } from '../sections/home';
import { liveSection } from '../sections/live';
import { materialsSection } from '../sections/materials';
import { privacySection } from '../sections/privacy';
import { publishingSection } from '../sections/publishing';
import { progressSection } from '../sections/progress';
import { quizzesSection } from '../sections/quizzes';
import { reportsSection } from '../sections/reports';
import { reviewsSection } from '../sections/reviews';
import { searchSection } from '../sections/search';
import { tasksSection } from '../sections/tasks';
import { topicSection } from '../sections/topic';
import { warmupsSection } from '../sections/warmups';
import type { Section } from './section';

// The section registry: add a section here and it gets its routes and navigation entry.
export const sections: Section[] = [
  homeSection,
  quizzesSection,
  liveSection,
  tasksSection,
  flashcardsSection,
  warmupsSection,
  materialsSection,
  progressSection,
  searchSection,
  topicSection,
  batchesSection,
  reviewsSection,
  reportsSection,
  publishingSection,
  accountSection,
  privacySection,
  guideSection,
  ...(import.meta.env.DEV ? [devUiSection] : []),
];
