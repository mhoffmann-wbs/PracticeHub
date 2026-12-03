import { checkImages, type ContentImage, type ImageUse } from '../images.ts';
import type { Issue } from '../issues.ts';
import type { Question, Quiz } from './model.ts';

// Images in a quiz (docs/plan/34-quiz-images.md): in quizzes/images/<quiz id>/, linked from the
// quiz's Markdown with a relative path, ![alt](images/name.png). Formats and names: ../images.ts.

/** The folder under quizzes/ that holds one folder of images per quiz. */
export const QUIZ_IMAGES_DIR = 'images';

/** Where a quiz's images are in the repository (relative to content/). */
export const quizImagesDir = (quizId: string) => `quizzes/${QUIZ_IMAGES_DIR}/${quizId}`;

/** All Markdown of a question that may show images: title, text, options, items, labels, explanation. */
export function questionMarkdown(q: Question): string {
  const parts = [q.title, q.body];
  if (q.type === 'single' || q.type === 'multi') parts.push(...q.options.map((o) => o.text));
  if (q.type === 'rank') parts.push(...q.items.map((i) => i.text));
  if (q.type === 'scale') parts.push(q.low ?? '', q.high ?? '');
  if ('explanation' in q && q.explanation) parts.push(q.explanation);
  return parts.join('\n');
}

/**
 * Checks a quiz's images: valid names, types and sizes, every image the intro or a question
 * shows exists, and every image is used. `file` is the quiz file's path.
 */
export function checkQuizImages(quiz: Quiz, images: readonly ContentImage[], file: string): Issue[] {
  const uses: ImageUse[] = [{ file, markdown: quiz.intro }, ...quiz.questions.map((q) => ({ file, label: `question ${q.id}: `, markdown: questionMarkdown(q) }))];
  return checkImages(images, quizImagesDir(quiz.meta.id), uses, `${quizImagesDir(quiz.meta.id)}/`, 'question');
}
