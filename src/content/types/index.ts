import type { ContentTypeDef } from '../contentType.ts';
import { cardsType } from './cards.ts';
import { materialType } from './material.ts';
import { quizType } from './quiz.ts';
import { warmupType } from './warmup.ts';

// Every content type the build knows.
export const contentTypes: ContentTypeDef[] = [materialType, quizType, cardsType, warmupType];
