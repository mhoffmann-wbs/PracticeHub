import type { Issue } from '../issues.ts';
import { checkImages, IMAGES_DIR, type ContentImage, type ImageUse } from '../images.ts';
import type { Pack } from './model.ts';

// Images in a pack folder's images/ (docs/plan/21-flashcard-images.md). Cards link them with a
// relative path, ![alt](images/name.png); the build publishes them next to the pack's JSON.
// Formats and names: ../images.ts.

export type PackImage = ContentImage;

/**
 * Checks a pack's images: valid names, types and sizes, every image a card or the intro shows
 * exists, and every image is used. `dir` is the pack folder in the files' paths.
 */
export function checkPackImages(pack: Pack, images: readonly PackImage[], dir: string): Issue[] {
  const at = (name: string) => (dir ? `${dir}/${name}` : name);
  const uses: ImageUse[] = [
    { file: at('pack.md'), markdown: pack.intro },
    ...pack.subtopics.flatMap((s) => s.cards.map((c) => ({ file: at(`${s.id}.md`), label: `card ${c.id}: `, markdown: `${c.front}\n${c.back}` }))),
  ];
  return checkImages(images, at(IMAGES_DIR), uses, "the pack's images folder", 'card');
}
