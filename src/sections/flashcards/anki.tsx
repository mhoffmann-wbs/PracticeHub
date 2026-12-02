import { FileOutput } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { CardsItem } from '../../content/cards/model';
import { noteGuid } from '../../runners/ankiCore';
import { sqlRunner, type AnkiNote, type AnkiPackage } from '../../runners';
import { Button } from '../../ui/Button';
import { renderMarkdown } from '../../ui/renderMarkdown';
import { useToast } from '../../ui/Toast';
import { imageNameOf, packImageUrl } from './images';

// Export to Anki (docs/plan/22-anki-export.md): cards rendered to HTML here, the package built
// by the SQL worker (sql.js).

/** Anki nests decks at "::"; a title containing it would nest by accident. */
const deckPart = (title: string) => title.replace(/::/g, ':').trim() || '-';

/** Media names are global in an Anki collection: prefixed with the pack id. */
const mediaName = (item: CardsItem, name: string) => `${item.id}-${name}`;

/** The pack as Anki notes, one deck per subtopic (inside one per group), with its images. */
export async function ankiPackage(item: CardsItem, now = Date.now(), fetchImpl: typeof fetch = fetch): Promise<AnkiPackage> {
  const images = new Set(item.images ?? []);
  const resolve = (src: string) => {
    const name = imageNameOf(src);
    return name && images.has(name) ? mediaName(item, name) : undefined;
  };
  const notes: AnkiNote[] = item.subtopics.flatMap((s) =>
    s.cards.map((card) => ({
      guid: noteGuid(`practicehub:${item.key}:${card.id}`),
      deck: ['PracticeHub', item.title, ...(s.group ? [s.group] : []), s.title].map(deckPart).join('::'),
      front: renderMarkdown(card.front, resolve).trim(),
      back: renderMarkdown(card.back, resolve).trim(),
      tags: s.topics ?? item.topics,
    })),
  );
  const media: Record<string, Uint8Array> = {};
  for (const name of images) {
    const res = await fetchImpl(packImageUrl(item.id, name)).catch(() => undefined);
    if (res?.ok) media[mediaName(item, name)] = new Uint8Array(await res.arrayBuffer());
  }
  return { name: item.title, notes, media, now };
}

/** "Export for Anki": builds the .apkg and saves it. */
export function AnkiExportButton({ item }: { item: CardsItem }) {
  const { t } = useTranslation();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const run = async () => {
    setBusy(true);
    try {
      const bytes = await sqlRunner.anki(await ankiPackage(item));
      const url = URL.createObjectURL(new Blob([bytes as Uint8Array<ArrayBuffer>], { type: 'application/octet-stream' }));
      const a = Object.assign(document.createElement('a'), { href: url, download: `${item.id || 'flashcards'}.apkg` });
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      toast(t('cards.ankiFailed'), 'error');
    } finally {
      setBusy(false);
    }
  };
  return (
    <Button size="s" icon={<FileOutput size={16} />} disabled={busy} title={t('cards.ankiHint')} onClick={() => void run()}>
      {busy ? t('cards.ankiBusy') : t('cards.anki')}
    </Button>
  );
}
