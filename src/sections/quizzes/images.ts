import { contentUrl } from '../../catalog/store';
import type { QuizItem } from '../../content/quiz/model';
import type { ImageResolver } from '../../ui/renderMarkdown';
import { imageNameOf } from '../../content/images';

// A library quiz's images (docs/plan/34-quiz-images.md), published next to its JSON.

/** Where the build publishes a library quiz's image. */
export const quizImageUrl = (quizId: string, name: string) => contentUrl(`quiz/${quizId}/images/${encodeURIComponent(name)}`);

const resolvers = new WeakMap<QuizItem, ImageResolver>();

/** Resolves a quiz's "images/…" paths to its published images (one stable function per item). */
export function quizImages(item: QuizItem): ImageResolver | undefined {
  const images = item.images;
  if (!images?.length) return undefined;
  let resolve = resolvers.get(item);
  if (!resolve) {
    resolve = (src) => {
      const name = imageNameOf(src);
      return name && images.includes(name) ? quizImageUrl(item.id, name) : undefined;
    };
    resolvers.set(item, resolve);
  }
  return resolve;
}
