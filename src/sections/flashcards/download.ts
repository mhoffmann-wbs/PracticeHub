import type { Pack } from '../../content/cards/model';
import { packToZip } from '../../content/importers/cards';

/** Saves the pack as a zip of its folder (the format the importer reads back). */
export function downloadPack(pack: Pack) {
  const url = URL.createObjectURL(new Blob([packToZip(pack) as Uint8Array<ArrayBuffer>], { type: 'application/zip' }));
  const a = Object.assign(document.createElement('a'), { href: url, download: `${pack.meta.id || 'flashcards'}.zip` });
  a.click();
  URL.revokeObjectURL(url);
}
