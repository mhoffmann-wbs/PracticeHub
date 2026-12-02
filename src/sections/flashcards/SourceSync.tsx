import { RefreshCw } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { PREP_GROUPINGS, type ImportedFrom, type Pack, type PrepGrouping } from '../../content/cards/model';
import { applyChanges, diffPacks, type PackChange } from '../../content/cards/sync';
import { formatIssue } from '../../content/issues';
import { Button } from '../../ui/Button';
import { Card as Box } from '../../ui/Card';
import { Checkbox, Field, FormError, Input, Select } from '../../ui/Field';
import { FolderError, importSource } from './importFiles';
import styles from './Flashcards.module.css';

type Check = { status: 'idle' } | { status: 'loading' } | { status: 'error'; message: string } | { status: 'done'; changes: PackChange[]; picked: boolean[] } | { status: 'applied'; count: number };

/** The first line of a card's front, for the list of changes. */
const firstLine = (markdown: string) => {
  const line = markdown.trim().split('\n')[0]!.replace(/[#*`_]/g, '').trim();
  return line.length > 100 ? `${line.slice(0, 99)}…` : line;
};

/**
 * Where the pack was imported from: checks the link for changes and pulls the chosen ones into the
 * editor (they're kept once the pack is published or saved). Cards only in the pack aren't
 * removed unless ticked: they may have been added here.
 */
export function SourceSync({ pack, onSource, onApply }: { pack: Pack; onSource: (source: ImportedFrom | undefined) => void; onApply: (pack: Pack) => void }) {
  const { t } = useTranslation();
  const source = pack.meta.importedFrom;
  const [check, setCheck] = useState<Check>({ status: 'idle' });
  const titleOf = (id: string) => pack.subtopics.find((s) => s.id === id)?.title ?? id;

  const setSource = (patch: Partial<ImportedFrom>) => {
    const next = { url: source?.url ?? '', ...(source?.grouping ? { grouping: source.grouping } : {}), ...patch };
    onSource(next.url.trim() ? next : undefined);
    setCheck({ status: 'idle' });
  };

  const run = async () => {
    if (!source) return;
    setCheck({ status: 'loading' });
    try {
      const result = await importSource(source, pack.meta.title);
      if (!result.pack) return setCheck({ status: 'error', message: result.issues.map(formatIssue).join(' ') || t('cards.importFailed') });
      const changes = diffPacks(pack, result.pack);
      setCheck({ status: 'done', changes, picked: changes.map((c) => c.kind !== 'removed') });
    } catch (err) {
      setCheck({ status: 'error', message: err instanceof FolderError ? t(`cards.folder.${err.reason}`) : t('cards.urlFailed') });
    }
  };

  const describe = (c: PackChange) => {
    switch (c.kind) {
      case 'added':
        return t('cardSource.added', { subtopic: c.create?.title ?? titleOf(c.subtopic), front: firstLine(c.card.front) });
      case 'changed':
        return t('cardSource.changed', { subtopic: titleOf(c.subtopic), front: firstLine(c.card.front) });
      case 'removed':
        return t('cardSource.removed', { subtopic: titleOf(c.subtopic), front: firstLine(c.card.front) });
      case 'renamed':
        return t('cardSource.renamed', { from: [c.from.group, c.from.title].filter(Boolean).join(' › '), to: [c.to.group, c.to.title].filter(Boolean).join(' › ') });
    }
  };

  return (
    <Box as="section" className={styles.details} aria-labelledby="card-source">
      <h2 id="card-source" className={styles.sourceHeading}>
        {t('cardSource.title')}
      </h2>
      <Field label={t('cardSource.url')} hint={t('cardSource.urlHint')}>
        {(p) => <Input {...p} type="url" placeholder="https://" value={source?.url ?? ''} onChange={(e) => setSource({ url: e.target.value })} />}
      </Field>
      <Field label={t('cards.grouping')}>
        {(p) => (
          <Select {...p} value={source?.grouping ?? 'objective'} disabled={!source} onChange={(e) => setSource({ grouping: e.target.value as PrepGrouping })}>
            {PREP_GROUPINGS.map((g) => (
              <option key={g} value={g}>
                {t(`cards.groupBy.${g}`)}
              </option>
            ))}
          </Select>
        )}
      </Field>
      <div className={styles.actions}>
        <Button icon={<RefreshCw size={18} />} disabled={!source || check.status === 'loading'} onClick={() => void run()}>
          {check.status === 'loading' ? t('cardSource.checking') : t('cardSource.check')}
        </Button>
      </div>
      <FormError>{check.status === 'error' ? check.message : undefined}</FormError>
      {check.status === 'applied' && <p role="status">{t('cardSource.applied', { count: check.count })}</p>}
      {check.status === 'done' && check.changes.length === 0 && <p role="status">{t('cardSource.upToDate')}</p>}
      {check.status === 'done' && check.changes.length > 0 && (
        <>
          <p role="status">{t('cardSource.found', { count: check.changes.length })}</p>
          <div className={styles.actions}>
            <Button size="s" variant="ghost" onClick={() => setCheck({ ...check, picked: check.changes.map(() => true) })}>
              {t('cards.selectAll')}
            </Button>
            <Button size="s" variant="ghost" onClick={() => setCheck({ ...check, picked: check.changes.map(() => false) })}>
              {t('cards.selectNone')}
            </Button>
          </div>
          <ul className={styles.changes}>
            {check.changes.map((c, i) => (
              <li key={i}>
                <Checkbox
                  label={describe(c)}
                  checked={check.picked[i]}
                  onChange={(e) => setCheck({ ...check, picked: check.picked.map((p, j) => (j === i ? e.target.checked : p)) })}
                />
              </li>
            ))}
          </ul>
          <div className={styles.actions}>
            <Button
              variant="primary"
              disabled={!check.picked.some(Boolean)}
              onClick={() => {
                const chosen = check.changes.filter((_, i) => check.picked[i]);
                onApply(applyChanges(pack, chosen));
                setCheck({ status: 'applied', count: chosen.length });
              }}
            >
              {t('cardSource.pull', { count: check.picked.filter(Boolean).length })}
            </Button>
          </div>
        </>
      )}
    </Box>
  );
}
