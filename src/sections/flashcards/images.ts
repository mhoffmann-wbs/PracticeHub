import { contentUrl } from '../../catalog/store';
import type { CardsItem } from '../../content/cards/model';
import type { ImageResolver } from '../../ui/renderMarkdown';

// A library pack's images (docs/plan/21-flashcard-images.md), published next to its JSON.

/** Where the build publishes a library pack's image. */
export const packImageUrl = (packId: string, name: string) => contentUrl(`cards/${packId}/images/${encodeURIComponent(name)}`);

/** The name in "images/<name>" (or "./images/<name>"), if that's what `src` is. */
export const imageNameOf = (src: string) => {
  const match = /^(?:\.\/)?images\/([^/]+)$/.exec(src);
  return match ? decodeURIComponent(match[1]!) : undefined;
};

const resolvers = new WeakMap<CardsItem, ImageResolver>();

/** Resolves a pack's "images/…" paths to its published images (one stable function per item). */
export function packImages(item: CardsItem): ImageResolver | undefined {
  const images = item.images;
  if (!images?.length) return undefined;
  let resolve = resolvers.get(item);
  if (!resolve) {
    resolve = (src) => {
      const name = imageNameOf(src);
      return name && images.includes(name) ? packImageUrl(item.id, name) : undefined;
    };
    resolvers.set(item, resolve);
  }
  return resolve;
}

/** A library pack's images by name, with the URLs they are published at (for the zip download). */
export const packImageUrls = (item: CardsItem): Record<string, string> => Object.fromEntries((item.images ?? []).map((name) => [name, packImageUrl(item.id, name)]));
