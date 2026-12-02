import type { Pack } from '../../content/cards/model';
import { packToZip } from '../../content/importers/cards';

/**
 * Saves the pack as a zip of its folder (the format the importer reads back), with its images:
 * bytes, or URLs to fetch them from (an image that can't be fetched is left out).
 */
export async function downloadPack(pack: Pack, images: Readonly<Record<string, string | Uint8Array>> = {}) {
  const fetched = await Promise.all(
    Object.entries(images).map(async ([name, src]) => {
      if (typeof src !== 'string') return [name, src] as const;
      const res = await fetch(src).catch(() => undefined);
      return res?.ok ? ([name, new Uint8Array(await res.arrayBuffer())] as const) : undefined;
    }),
  );
  const zip = packToZip(pack, Object.fromEntries(fetched.filter((e) => e !== undefined)));
  const url = URL.createObjectURL(new Blob([zip as Uint8Array<ArrayBuffer>], { type: 'application/zip' }));
  const a = Object.assign(document.createElement('a'), { href: url, download: `${pack.meta.id || 'flashcards'}.zip` });
  a.click();
  URL.revokeObjectURL(url);
}
