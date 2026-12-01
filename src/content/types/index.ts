import type { ContentTypeDef } from '../contentType.ts';
import { materialType } from './material.ts';
import { quizType } from './quiz.ts';

// Every content type the build knows. Later steps add quizzes, flashcards and warmups here.
export const contentTypes: ContentTypeDef[] = [materialType, quizType];
