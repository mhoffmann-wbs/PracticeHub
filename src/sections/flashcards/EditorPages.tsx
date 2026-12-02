import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useParams } from 'react-router';
import { z } from 'zod';
import { NotFound } from '../../app/NotFound';
import { RequireInstructor } from '../../app/RequireInstructor';
import { usePageTitle } from '../../app/usePageTitle';
import { WithCatalog } from '../../catalog/WithCatalog';
import type { Pack } from '../../content/cards/model';
import type { SourceFile } from '../../content/contentType';
import { parsePack } from '../../content/cards/parse';
import { splitFrontMatter } from '../../content/markdown';
import type { Catalog, CatalogEntry } from '../../content/schema';
import { readStored, writeStored } from '../../lib/storage';
import { ConnectGitHub } from '../../publish/editorParts';
import { usePublisher } from '../../publish/session';
import { FormError } from '../../ui/Field';
import { Skeleton } from '../../ui/Skeleton';
import { getMyPack } from './local';
import { emptyPack, PackEditor } from './PackEditor';

const IMPORT_KEY = 'cardImport';
const importedSchema = z.array(z.object({ path: z.string(), text: z.string() }));

/** Hands an imported pack (as files) to the library editor. */
export function handOverImport(files: { path: string; text: string }[]) {
  writeStored(IMPORT_KEY, files);
}

/** Instructors: a new library pack (/flashcards/repo/new), empty or from the importer. */
export function RepoNewPackPage() {
  const { t } = useTranslation();
  usePageTitle(t('cardEditor.newTitle'));
  const [initial] = useState(() => {
    const files = readStored(IMPORT_KEY, importedSchema);
    writeStored(IMPORT_KEY, null);
    return files ? parsePack(files, '', { draft: true }).pack : undefined;
  });
  return (
    <RequireInstructor>
      <WithCatalog>
        {(catalog) => <PackEditor initial={initial ?? emptyPack(catalog.courses[0]?.id)} target={{ kind: 'repo', catalog }} fixedIds={false} />}
      </WithCatalog>
    </RequireInstructor>
  );
}

/** Instructors: edit a library pack (/flashcards/:id/edit), starting from its files on main. */
export function RepoEditPackPage() {
  const { t } = useTranslation();
  usePageTitle(t('cardEditor.editTitle'));
  const { id } = useParams();
  return (
    <RequireInstructor>
      <WithCatalog>
        {(catalog) => {
          const entry = catalog.entries.find((e) => e.type === 'cards' && e.id === id);
          return entry?.source ? <LoadPack catalog={catalog} entry={entry} /> : <NotFound />;
        }}
      </WithCatalog>
    </RequireInstructor>
  );
}

type Loaded = { status: 'loading' } | { status: 'error'; path: string } | { status: 'ready'; pack: Pack; packSha: string; files: SourceFile[] };

function LoadPack({ catalog, entry }: { catalog: Catalog; entry: CatalogEntry }) {
  const { t } = useTranslation();
  const publisher = usePublisher();
  const github = publisher.github;
  const dir = `content/flashcards/${entry.id}`;
  const [loaded, setLoaded] = useState<Loaded>({ status: 'loading' });

  useEffect(() => {
    if (!github) return;
    let cancelled = false;
    void (async () => {
      const packFile = await github.getFile(`${dir}/pack.md`);
      if (!packFile) throw new Error(`${dir}/pack.md`);
      // The subtopic files are the ones pack.md lists.
      const ids = [...(splitFrontMatter(packFile.text).data ?? '').matchAll(/^\s*-\s*\{?\s*id:\s*["']?([a-z0-9-]+)/gm)].map((m) => m[1]!);
      const files = [{ path: 'pack.md', text: packFile.text }];
      for (const sid of ids) {
        const f = await github.getFile(`${dir}/${sid}.md`);
        if (f) files.push({ path: `${sid}.md`, text: f.text });
      }
      const pack = parsePack(files, '', { draft: true }).pack;
      if (!pack) throw new Error(dir);
      if (!cancelled) setLoaded({ status: 'ready', pack, packSha: packFile.sha, files });
    })().catch(() => !cancelled && setLoaded({ status: 'error', path: dir }));
    return () => {
      cancelled = true;
    };
  }, [github, dir]);

  if (!github) return <ConnectGitHub title={t('cardEditor.editTitle')} publisher={publisher} />;
  if (loaded.status === 'loading') return <Skeleton lines={8} />;
  if (loaded.status === 'error') return <FormError>{t('publish.loadFailed', { path: loaded.path })}</FormError>;
  return (
    <PackEditor
      initial={loaded.pack}
      target={{ kind: 'repo', catalog, editing: { packSha: loaded.packSha, files: loaded.files } }}
      fixedIds
    />
  );
}

/** A new pack of the student's own (/flashcards/mine/new). */
export function OwnNewPackPage() {
  const { t } = useTranslation();
  usePageTitle(t('cardEditor.newOwnTitle'));
  return <PackEditor initial={emptyPack()} target={{ kind: 'own' }} fixedIds={false} />;
}

/** Edit one of the student's own packs (/flashcards/mine/:packId/edit). */
export function OwnEditPackPage() {
  const { t } = useTranslation();
  usePageTitle(t('cardEditor.editOwnTitle'));
  const { packId = '' } = useParams();
  const [mine] = useState(() => getMyPack(packId));
  if (!mine) return <NotFound />;
  return <PackEditor initial={mine.pack} target={{ kind: 'own', id: packId }} fixedIds />;
}
