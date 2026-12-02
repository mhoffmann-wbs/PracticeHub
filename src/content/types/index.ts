import type { ContentTypeDef } from '../contentType.ts';
import { cardsType } from './cards.ts';
import { materialType } from './material.ts';
import { quizType } from './quiz.ts';

// Every content type the build knows. Later steps add warmups here.
export const contentTypes: ContentTypeDef[] = [materialType, quizType, cardsType];
