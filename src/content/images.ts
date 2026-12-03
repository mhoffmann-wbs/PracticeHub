// Images that live in the repository next to content (flashcard packs, quizzes): the formats,
// names and size allowed, and how Markdown links them (![alt](images/name.png)).

import type { Issue } from './issues.ts';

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

/** The name in "images/<name>" (or "./images/<name>"), if that's what `src` is. */
export const imageNameOf = (src: string) => {
  const match = /^(?:\.\/)?images\/([^/]+)$/.exec(src);
  return match ? decodeURIComponent(match[1]!) : undefined;
};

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

export interface ContentImage {
  /** Path as in the source files, e.g. "flashcards/aws/images/vpc.png". */
  path: string;
  /** Size in bytes, when known (editors know only the names of images already on main). */
  size?: number;
}

/** Markdown that may show images, and where to report a missing one. */
export interface ImageUse {
  file: string;
  /** Prefix of the message, e.g. "card c1: ". */
  label?: string;
  markdown: string;
}

/**
 * Checks the images in `folder` (as in the files' paths): valid names, types and sizes, every
 * image the Markdown shows exists, and every image is used. `where` names the folder in messages
 * ("the pack's images folder"), `user` what shows images ("card").
 */
export function checkImages(images: readonly ContentImage[], folder: string, uses: readonly ImageUse[], where: string, user: string): Issue[] {
  const issues: Issue[] = [];
  const names = new Set<string>();
  for (const image of images) {
    const name = image.path.slice(folder.length + 1);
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
  for (const use of uses) {
    for (const name of imageRefs(use.markdown)) {
      used.add(name);
      if (!names.has(name)) issues.push({ severity: 'error', file: use.file, message: `${use.label ?? ''}image "images/${name}" not found in ${where}` });
    }
  }
  for (const name of names) {
    if (!used.has(name)) issues.push({ severity: 'warning', file: `${folder}/${name}`, message: `image not used by any ${user}` });
  }
  return issues;
}
