import type { Issue } from '../issues.ts';
import type { Pack } from './model.ts';

// Images in a pack folder's images/ (docs/plan/21-flashcard-images.md). Cards link them with a
// relative path, ![alt](images/name.png); the build publishes them next to the pack's JSON.

export const IMAGES_DIR = 'images';
export const IMAGE_TYPES: Readonly<Record<string, string>> = {
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  gif: 'image/gif',
  webp: 'image/webp',
  svg: 'image/svg+xml',
};
/** Keeps the repository and offline caches small. */
export const MAX_IMAGE_BYTES = 1024 * 1024;

const NAME = /^[a-z0-9][a-z0-9._-]*\.(png|jpe?g|gif|webp|svg)$/;

export const extensionOf = (path: string) => /\.([a-z0-9]+)$/i.exec(path)?.[1]?.toLowerCase() ?? '';
export const isImagePath = (path: string) => extensionOf(path) in IMAGE_TYPES;
export const isImageName = (name: string) => NAME.test(name);

/** The names of images/… that Markdown shows as images, in order, without repeats. */
export function imageRefs(markdown: string): string[] {
  return [...new Set([...markdown.matchAll(/!\[[^\]]*\]\(\s*<?(?:\.\/)?images\/([^)\s>]+)/g)].map((m) => decodeURIComponent(m[1]!)))];
}

/** An uploaded file's name made valid (lowercase, safe characters) and unique among `taken`. */
export function imageName(fileName: string, taken: ReadonlySet<string>): string {
  const ext = extensionOf(fileName) === 'jpeg' ? 'jpg' : extensionOf(fileName);
  const base =
    fileName
      .replace(/\.[^.]*$/, '')
      .toLowerCase()
      .normalize('NFKD')
      .replace(/[^a-z0-9._-]+/g, '-')
      .replace(/^[^a-z0-9]+|-+$/g, '') || 'image';
  let name = `${base}.${ext}`;
  for (let n = 2; taken.has(name); n++) name = `${base}-${n}.${ext}`;
  return name;
}

export interface PackImage {
  /** Path as in the source files, e.g. "flashcards/aws/images/vpc.png". */
  path: string;
  /** Size in bytes, when known (the editor knows only the names of images already on main). */
  size?: number;
}

/**
 * Checks a pack's images: valid names, types and sizes, every image a card or the intro shows
 * exists, and every image is used. `dir` is the pack folder in the files' paths.
 */
export function checkPackImages(pack: Pack, images: readonly PackImage[], dir: string): Issue[] {
  const issues: Issue[] = [];
  const at = (name: string) => (dir ? `${dir}/${name}` : name);
  const names = new Set<string>();
  for (const image of images) {
    const name = image.path.slice(at(`${IMAGES_DIR}/`).length);
    if (!isImageName(name)) {
      issues.push({ severity: 'error', file: image.path, message: 'image names use lowercase letters, digits, ".", "_" and "-", and end in .png, .jpg, .gif, .webp or .svg' });
      continue;
    }
    if (image.size !== undefined && image.size > MAX_IMAGE_BYTES) {
      issues.push({ severity: 'error', file: image.path, message: `image is ${Math.ceil(image.size / 1024)} KB; keep images under ${MAX_IMAGE_BYTES / 1024} KB` });
    }
    names.add(name);
  }

  const used = new Set<string>();
  for (const name of imageRefs(pack.intro)) {
    used.add(name);
    if (!names.has(name)) issues.push({ severity: 'error', file: at('pack.md'), message: `image "images/${name}" not found in the pack's images folder` });
  }
  for (const s of pack.subtopics) {
    for (const c of s.cards) {
      for (const name of imageRefs(`${c.front}\n${c.back}`)) {
        used.add(name);
        if (!names.has(name)) issues.push({ severity: 'error', file: at(`${s.id}.md`), message: `card ${c.id}: image "images/${name}" not found in the pack's images folder` });
      }
    }
  }
  for (const name of names) {
    if (!used.has(name)) issues.push({ severity: 'warning', file: at(`${IMAGES_DIR}/${name}`), message: 'image not used by any card' });
  }
  return issues;
}
