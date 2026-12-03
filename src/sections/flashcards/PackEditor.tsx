import { ArrowDown, ArrowUp, ClipboardCopy, Copy, Download, GitPullRequest, ImagePlus, Plus, Save, Trash2, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router';
import { z } from 'zod';
import { useVocabulary } from '../../catalog/useCatalog';
import { IMAGE_TYPES, imageName, IMAGES_DIR, isImagePath, MAX_IMAGE_BYTES } from '../../content/cards/images';
import { DEFAULT_NEW_PER_DAY, newCardId, type Card, type Pack, type PackMeta } from '../../content/cards/model';
import { parsePack } from '../../content/cards/parse';
import { serializePack } from '../../content/cards/serialize';
import { slugify } from '../../content/markdown';
import { normalizeText } from '../../content/quiz/scoring';
import type { SourceFile } from '../../content/contentType';
import type { Catalog } from '../../content/schema';
import type { Topic } from '../../content/vocabSchema';
import { NewTopicForm, useReportLink, useRevealItem } from '../../publish/editorParts';
import type { FileChange, GitHub } from '../../publish/github';
import { PublishDialog } from '../../publish/PublishDialog';
import { useDraft } from '../../publish/useDraft';
import { topicsYamlAppend, validateContentFiles } from '../../publish/validate';
import { Button, IconButton } from '../../ui/Button';
import { Card as Box } from '../../ui/Card';
import { Checkbox, Field, FormError, Input, Select } from '../../ui/Field';
import { Markdown } from '../../ui/Markdown';
import type { ImageResolver } from '../../ui/renderMarkdown';
import { useToast } from '../../ui/Toast';
import { downloadPack } from './download';
import { imageNameOf, packImageUrl } from './images';
import { saveMyPack } from './local';
import { SourceSync } from './SourceSync';
import styles from './Flashcards.module.css';

/** Where the pack goes: the repository (a pull request) or this browser. */
export type EditorTarget =
  | {
      kind: 'repo';
      catalog: Catalog;
      /** A library pack's files and the names of its images, as on main. */
      editing?: { packSha: string; files: SourceFile[]; images: string[] };
      /** Images that come with an imported pack. */
      newImages?: Record<string, Uint8Array>;
    }
  | { kind: 'own'; id?: string };

/** An image of the pack in the editor: on main already, or new (with its bytes, to publish). */
interface EditImage {
  name: string;
  /** For the preview: the published image, or an object URL of a new one. */
  url: string;
  bytes?: Uint8Array;
}

const objectUrl = (name: string, bytes: Uint8Array) => URL.createObjectURL(new Blob([bytes as Uint8Array<ArrayBuffer>], { type: IMAGE_TYPES[name.split('.').pop()!] }));

interface EditSubtopic {
  /** React key; stays when the title (and so a new subtopic's id) changes. */
  key: string;
  id: string;
  /** Loaded subtopics keep their id; new ones take it from the title. */
  fixed: boolean;
  title: string;
  group: string;
  topics?: string[];
  cards: Card[];
}

export const emptyPack = (course?: string): Pack => ({
  meta: { id: '', title: '', courses: course ? [course] : [], topics: [], visibility: 'public', authors: [], newPerDay: DEFAULT_NEW_PER_DAY, subtopics: [] },
  intro: '',
  subtopics: [{ id: 'basics', title: 'Basics', cards: [] }],
});

/** Subtopics that arrive with an id (loaded, imported) keep it; new ones get one from their title. */
const toEdit = (pack: Pack): EditSubtopic[] =>
  pack.subtopics.map((s, i) => ({ key: `s${i}-${s.id}`, id: s.id, fixed: true, title: s.title, group: s.group ?? '', topics: s.topics, cards: s.cards }));

/** Subtopic ids from titles, unique within the pack. */
function withIds(subtopics: EditSubtopic[]): EditSubtopic[] {
  const taken = new Set(subtopics.filter((s) => s.fixed).map((s) => s.id));
  return subtopics.map((s) => {
    if (s.fixed) return s;
    const base = slugify(s.title) || 'subtopic';
    let id = base;
    for (let n = 2; taken.has(id); n++) id = `${base}-${n}`;
    taken.add(id);
    return { ...s, id };
  });
}

const filesSchema = z.array(z.object({ path: z.string(), text: z.string() }));

/** Flashcard pack editor: details, subtopics and cards; publishes a pull request or saves to the browser. */
export function PackEditor({ initial, target, fixedIds }: { initial: Pack; target: EditorTarget; fixedIds: boolean }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const repo = target.kind === 'repo' ? target : undefined;
  const editing = repo?.editing !== undefined || (target.kind === 'own' && target.id !== undefined);
  // From a problem report: the reported card is selected.
  const reported = useReportLink().item;
  useRevealItem(reported);
  const [meta, setMetaState] = useState<PackMeta>(initial.meta);
  const [customId, setCustomId] = useState<string | undefined>(fixedIds || initial.meta.id ? initial.meta.id : undefined);
  const [intro, setIntro] = useState(initial.intro);
  const [subtopics, setSubtopicsState] = useState<EditSubtopic[]>(() => toEdit(initial));
  const [newTopics, setNewTopics] = useState<Topic[]>([]);
  const [preview, setPreview] = useState(false);
  const [problems, setProblems] = useState<string[]>([]);
  const [publishing, setPublishing] = useState<string>();
  const packSha = repo?.editing?.packSha;
  const toast = useToast();
  const [images, setImages] = useState<EditImage[]>(() => [
    ...(repo?.editing?.images ?? []).map((name) => ({ name, url: packImageUrl(initial.meta.id, name) })),
    ...Object.entries(repo?.newImages ?? {}).map(([name, bytes]) => ({ name, bytes, url: objectUrl(name, bytes) })),
  ]);
  // New images' object URLs live until the editor closes.
  const latestImages = useRef(images);
  useEffect(() => {
    latestImages.current = images;
  }, [images]);
  useEffect(() => {
    return () => latestImages.current.forEach((i) => i.bytes && URL.revokeObjectURL(i.url));
  }, []);
  const resolveImage = useMemo<ImageResolver>(() => (src) => images.find((i) => i.name === imageNameOf(src))?.url, [images]);

  const id = customId ?? slugify(meta.title);
  const pack: Pack = useMemo(() => {
    const subs = withIds(subtopics).map((s) => ({ id: s.id, title: s.title.trim(), ...(s.group.trim() ? { group: s.group.trim() } : {}), ...(s.topics ? { topics: s.topics } : {}), cards: s.cards }));
    return { meta: { ...meta, id, subtopics: subs.map(({ id: sid, title, group }) => ({ id: sid, title, ...(group ? { group } : {}) })) }, intro, subtopics: subs };
  }, [meta, id, intro, subtopics]);
  const text = JSON.stringify(serializePack(pack));
  const [pristine] = useState(text);
  const draftKey = repo ? `cards:${repo.editing ? initial.meta.id : 'new'}` : `cards:own:${target.kind === 'own' ? (target.id ?? 'new') : ''}`;
  const draft = useDraft(draftKey, text, pristine);

  const setMeta = (patch: Partial<PackMeta>) => setMetaState((m) => ({ ...m, ...patch }));
  const setSubtopics = (fn: (s: EditSubtopic[]) => EditSubtopic[]) => setSubtopicsState((s) => fn(s));
  const updateSubtopic = (key: string, patch: Partial<EditSubtopic>) => setSubtopics((list) => list.map((s) => (s.key === key ? { ...s, ...patch } : s)));
  const takenCardIds = () => new Set(subtopics.flatMap((s) => s.cards.map((c) => c.id)));
  const updateCard = (key: string, cardId: string, patch: Partial<Card>) =>
    setSubtopics((list) => list.map((s) => (s.key === key ? { ...s, cards: s.cards.map((c) => (c.id === cardId ? { ...c, ...patch } : c)) } : s)));
  const moveCard = (from: string, to: string, card: Card) =>
    setSubtopics((list) => list.map((s) => (s.key === from ? { ...s, cards: s.cards.filter((c) => c.id !== card.id) } : s.key === to ? { ...s, cards: [...s.cards, card] } : s)));

  const vocab = useVocabulary(repo?.catalog ?? { version: '', defaultLanguage: 'en', courses: [], topics: [], sets: [], datasets: [], badges: [], entries: [] });
  const toggle = (list: string[], value: string, on: boolean) => (on ? [...new Set([...list, value])] : list.filter((x) => x !== value));
  const allTopics = [...vocab.topics, ...newTopics.map((tp) => ({ id: tp.id, name: tp.name.en, courses: tp.courses }))];

  // Cards with the same front (e.g. imported twice).
  const duplicates = useMemo(() => {
    const seen = new Map<string, number>();
    for (const s of subtopics) for (const c of s.cards) seen.set(normalizeText(c.front), (seen.get(normalizeText(c.front)) ?? 0) + 1);
    return new Set([...seen.entries()].filter(([front, n]) => front && n > 1).map(([front]) => front));
  }, [subtopics]);

  const restore = (draftText: string) => {
    const files = filesSchema.safeParse(JSON.parse(draftText));
    const restored = files.success ? parsePack(files.data, '', { draft: true }).pack : undefined;
    if (!restored) return;
    setMetaState(restored.meta);
    setIntro(restored.intro);
    setSubtopicsState(toEdit(restored));
  };

  const check = (): string[] => {
    const found: string[] = [];
    if (!meta.title.trim()) found.push(t('editor.needsTitle'));
    if (repo && !meta.courses.length) found.push(t('editor.needsCourse'));
    if (!pack.subtopics.length) found.push(t('cardEditor.needsSubtopic'));
    pack.subtopics.forEach((s) => {
      if (!s.title) found.push(t('cardEditor.needsSubtopicTitle'));
      s.cards.forEach((c, i) => {
        if (!c.front.trim() || !c.back.trim()) found.push(t('cardEditor.needsFrontBack', { subtopic: s.title, n: i + 1 }));
      });
    });
    if (found.length) return found;
    const files = serializePack(pack);
    const issues = repo
      ? validateContentFiles(
          [
            ...files.map((f) => ({ path: `content/flashcards/${id}/${f.path}`, text: f.text })),
            ...images.map((i) => ({ path: `content/flashcards/${id}/${IMAGES_DIR}/${i.name}`, text: '', bytes: i.bytes })),
          ],
          repo.catalog,
          newTopics,
        )
      : parsePack(files, '', { draft: true }).issues;
    return issues.filter((i) => i.severity === 'error').map((i) => (i.line ? `${i.file}:${i.line}: ${i.message}` : `${i.file}: ${i.message}`));
  };

  const addImages = async (files: File[]) => {
    const found: string[] = [];
    const taken = new Set(images.map((i) => i.name));
    const added: EditImage[] = [];
    for (const file of files) {
      if (!isImagePath(file.name)) found.push(t('cardEditor.imageType', { name: file.name }));
      else if (file.size > MAX_IMAGE_BYTES) found.push(t('cardEditor.imageTooBig', { name: file.name, kb: MAX_IMAGE_BYTES / 1024 }));
      else {
        const name = imageName(file.name, taken);
        taken.add(name);
        const bytes = new Uint8Array(await file.arrayBuffer());
        added.push({ name, bytes, url: objectUrl(name, bytes) });
      }
    }
    setImages((list) => [...list, ...added]);
    setProblems(found);
  };

  const submit = () => {
    const found = check();
    setProblems(found);
    if (found.length) return;
    if (repo) return setPublishing(serializePack(pack)[0]!.text);
    const saved = saveMyPack(pack, target.kind === 'own' ? target.id : undefined);
    draft.discard();
    navigate(`/flashcards/mine/${saved}`);
  };

  const prepare = async (github: GitHub, login: string) => {
    const authors = meta.authors.includes(login) ? meta.authors : [...meta.authors, login];
    const dir = `content/flashcards/${id}`;
    const before = new Map((repo?.editing?.files ?? []).map((f) => [f.path, f.text]));
    const after = serializePack({ ...pack, meta: { ...pack.meta, authors } });
    // Only what changed: edited and new files, and the files of removed subtopics.
    const files: FileChange[] = after.filter((f) => before.get(f.path) !== f.text).map((f) => ({ path: `${dir}/${f.path}`, content: f.text }));
    for (const old of before.keys()) if (!after.some((f) => f.path === old)) files.push({ path: `${dir}/${old}`, content: null });
    // New images, and the images removed from the pack.
    const added = images.filter((i) => i.bytes);
    const removed = (repo?.editing?.images ?? []).filter((name) => !images.some((i) => i.name === name));
    for (const i of added) files.push({ path: `${dir}/${IMAGES_DIR}/${i.name}`, content: null, bytes: i.bytes });
    for (const name of removed) files.push({ path: `${dir}/${IMAGES_DIR}/${name}`, content: null });
    const count = pack.subtopics.reduce((n, s) => n + s.cards.length, 0);
    const changes = [repo?.editing ? `Flashcard pack "${meta.title}" updated (${count} cards).` : `New flashcard pack "${meta.title}" (${count} cards, ${pack.subtopics.length} subtopics).`];
    if (added.length) changes.push(`New image(s): ${added.map((i) => i.name).join(', ')}.`);
    if (removed.length) changes.push(`Removed image(s): ${removed.join(', ')}.`);
    if (newTopics.length) {
      const topics = await github.getFile('content/topics.yml');
      files.push({ path: 'content/topics.yml', content: topicsYamlAppend(topics?.text ?? '', newTopics) });
      changes.push(`New topic(s): ${newTopics.map((tp) => tp.id).join(', ')}.`);
    }
    return { files, changes };
  };

  const title = repo ? (repo.editing ? t('cardEditor.editTitle') : t('cardEditor.newTitle')) : editing ? t('cardEditor.editOwnTitle') : t('cardEditor.newOwnTitle');
  const backTo = repo ? (repo.editing ? `/flashcards/${initial.meta.id}` : '/flashcards') : target.kind === 'own' && target.id ? `/flashcards/mine/${target.id}` : '/flashcards?tab=mine';

  return (
    <>
      <Link to={backTo} className={styles.back}>
        ← {t('cards.backToPacks')}
      </Link>
      <div className={styles.editorHeader}>
        <h1>{title}</h1>
        <div className={styles.actions}>
          <Button icon={<Download size={18} />} onClick={() => void downloadPack(pack, Object.fromEntries(images.map((i) => [i.name, i.bytes ?? i.url])))}>
            {t('cards.download')}
          </Button>
          <Button variant="primary" icon={repo ? <GitPullRequest size={18} /> : <Save size={18} />} onClick={submit}>
            {repo ? t('editor.publish') : t('cardEditor.save')}
          </Button>
        </div>
      </div>
      <p className={styles.muted}>{repo ? t('editor.repoHint') : t('cardEditor.ownHint')}</p>
      {draft.found && (
        <div className={styles.notice} role="status">
          {t('editor.draftFound', { date: new Date(draft.found.at).toLocaleString() })}{' '}
          <Button size="s" onClick={() => restore(draft.found!.text)}>
            {t('editor.restoreDraft')}
          </Button>{' '}
          <Button size="s" variant="ghost" onClick={draft.discard}>
            {t('editor.discardDraft')}
          </Button>
        </div>
      )}
      <FormError>
        {problems.length > 0 && (
          <ul>
            {problems.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        )}
      </FormError>

      <Box as="section" className={styles.details} aria-label={t('editor.details')}>
        <Field label={t('editor.title')}>{(p) => <Input {...p} value={meta.title} onChange={(e) => setMeta({ title: e.target.value })} />}</Field>
        {repo && (
          <Field label={t('editor.id')} hint={fixedIds ? t('editor.idFixed') : t('editor.idHint')}>
            {(p) => <Input {...p} value={id} readOnly={fixedIds} onChange={(e) => setCustomId(slugify(e.target.value) || undefined)} />}
          </Field>
        )}
        <Field label={t('editor.description')}>{(p) => <Input {...p} value={meta.description ?? ''} onChange={(e) => setMeta({ description: e.target.value || undefined })} />}</Field>
        {repo && (
          <>
            <fieldset className={styles.fieldset}>
              <legend>{t('catalog.filter.course')}</legend>
              <div className={styles.checks}>
                {vocab.courses.map((c) => (
                  <Checkbox key={c.id} label={c.name} checked={meta.courses.includes(c.id)} onChange={(e) => setMeta({ courses: toggle(meta.courses, c.id, e.target.checked) })} />
                ))}
              </div>
            </fieldset>
            <fieldset className={styles.fieldset}>
              <legend>{t('catalog.filter.topic')}</legend>
              <div className={styles.checks}>
                {allTopics.map((tp) => (
                  <Checkbox key={tp.id} label={tp.name} checked={meta.topics.includes(tp.id)} onChange={(e) => setMeta({ topics: toggle(meta.topics, tp.id, e.target.checked) })} />
                ))}
              </div>
              <NewTopicForm
                courses={meta.courses}
                taken={allTopics.map((tp) => tp.id)}
                onAdd={(topic) => {
                  setNewTopics([...newTopics, topic]);
                  setMeta({ topics: [...meta.topics, topic.id] });
                }}
              />
              {newTopics.map((tp) => (
                <p key={tp.id} className={styles.muted}>
                  {t('editor.newTopicPending', { name: tp.name.en, id: tp.id })}{' '}
                  <Button
                    size="s"
                    variant="ghost"
                    icon={<X size={14} />}
                    onClick={() => {
                      setNewTopics(newTopics.filter((x) => x.id !== tp.id));
                      setMeta({ topics: meta.topics.filter((x) => x !== tp.id) });
                    }}
                  >
                    {t('editor.removeTopic')}
                  </Button>
                </p>
              ))}
            </fieldset>
          </>
        )}
        <div className={styles.row}>
          <Field label={t('catalog.filter.lang')}>
            {(p) => (
              <Select {...p} value={meta.lang ?? ''} onChange={(e) => setMeta({ lang: (e.target.value || undefined) as 'en' | 'de' | undefined })}>
                <option value="">{t('editor.langDefault')}</option>
                <option value="en">{t('language.en')}</option>
                <option value="de">{t('language.de')}</option>
              </Select>
            )}
          </Field>
          <Field label={t('cardEditor.newPerDay')} hint={t('cardEditor.newPerDayHint')}>
            {(p) => <Input {...p} type="number" min={1} max={500} value={meta.newPerDay} onChange={(e) => setMeta({ newPerDay: Math.max(1, Math.min(500, Math.round(Number(e.target.value) || DEFAULT_NEW_PER_DAY))) })} />}
          </Field>
          {repo && (
            <Field label={t('editor.visibility')}>
              {(p) => (
                <Select {...p} value={meta.visibility} onChange={(e) => setMeta({ visibility: e.target.value as 'public' | 'hidden' })}>
                  <option value="public">{t('editor.public')}</option>
                  <option value="hidden">{t('editor.hidden')}</option>
                </Select>
              )}
            </Field>
          )}
        </div>
        <Field label={t('cardEditor.intro')}>{(p) => <textarea {...p} className={styles.textarea} rows={3} value={intro} onChange={(e) => setIntro(e.target.value)} />}</Field>
      </Box>

      {repo && (
        <Box as="section" className={styles.details} aria-labelledby="pack-images">
          <h2 id="pack-images">{t('cardEditor.images')}</h2>
          <p className={styles.muted}>{t('cardEditor.imagesHint', { kb: MAX_IMAGE_BYTES / 1024 })}</p>
          {images.length > 0 && (
            <ul className={styles.imageList}>
              {images.map((image) => (
                <li key={image.name} className={styles.imageItem}>
                  <img src={image.url} alt="" className={styles.imageThumb} />
                  <code className={styles.imageName}>{`images/${image.name}`}</code>
                  <span className={styles.rowActions}>
                    <IconButton
                      label={t('cardEditor.copyImage', { name: image.name })}
                      icon={<ClipboardCopy size={18} />}
                      onClick={() =>
                        void navigator.clipboard.writeText(`![](images/${image.name})`).then(
                          () => toast(t('cardEditor.imageCopied'), 'success'),
                          () => toast(t('cardEditor.copyFailed'), 'error'),
                        )
                      }
                    />
                    <IconButton
                      label={t('cardEditor.removeImage', { name: image.name })}
                      icon={<Trash2 size={18} />}
                      onClick={() => {
                        if (image.bytes) URL.revokeObjectURL(image.url);
                        setImages((list) => list.filter((i) => i.name !== image.name));
                      }}
                    />
                  </span>
                </li>
              ))}
            </ul>
          )}
          <label className={styles.fileButton}>
            <ImagePlus size={18} aria-hidden="true" /> {t('cardEditor.addImages')}
            <input
              type="file"
              multiple
              accept={Object.keys(IMAGE_TYPES).map((ext) => `.${ext}`).join(',')}
              onChange={(e) => {
                const list = [...(e.target.files ?? [])];
                e.target.value = '';
                void addImages(list);
              }}
            />
          </label>
        </Box>
      )}

      <SourceSync pack={pack} onSource={(importedFrom) => setMeta({ importedFrom })} onApply={(next) => setSubtopicsState(toEdit(next))} />

      <div className={styles.editorHeader}>
        <h2>{t('cardEditor.cards', { count: pack.subtopics.reduce((n, s) => n + s.cards.length, 0) })}</h2>
        <Checkbox label={t('cardEditor.preview')} checked={preview} onChange={(e) => setPreview(e.target.checked)} />
      </div>
      {duplicates.size > 0 && <p className={styles.notice}>{t('cardEditor.duplicates', { count: duplicates.size })}</p>}

      {subtopics.map((s, si) => (
        <section key={s.key} className={styles.editSubtopic} aria-label={s.title || t('cardEditor.subtopic')}>
          <div className={styles.subtopicHead}>
            <Field label={t('cardEditor.subtopicTitle')}>{(p) => <Input {...p} value={s.title} onChange={(e) => updateSubtopic(s.key, { title: e.target.value })} />}</Field>
            <Field label={t('cardEditor.group')} hint={t('cardEditor.groupHint')}>
              {(p) => <Input {...p} value={s.group} onChange={(e) => updateSubtopic(s.key, { group: e.target.value })} />}
            </Field>
            <div className={styles.rowActions}>
              <IconButton label={t('cardEditor.moveUp')} icon={<ArrowUp size={18} />} disabled={si === 0} onClick={() => setSubtopics((l) => swap(l, si, si - 1))} />
              <IconButton label={t('cardEditor.moveDown')} icon={<ArrowDown size={18} />} disabled={si === subtopics.length - 1} onClick={() => setSubtopics((l) => swap(l, si, si + 1))} />
              <IconButton
                label={t('cardEditor.deleteSubtopic')}
                icon={<Trash2 size={18} />}
                onClick={() => {
                  if (s.cards.length && !window.confirm(t('cardEditor.confirmDeleteSubtopic', { title: s.title, count: s.cards.length }))) return;
                  setSubtopics((l) => l.filter((x) => x.key !== s.key));
                }}
              />
            </div>
          </div>
          <ol className={styles.editCards}>
            {s.cards.map((c, ci) => (
              <li key={c.id} id={`edit-${c.id}`} data-duplicate={duplicates.has(normalizeText(c.front)) || undefined} data-selected={c.id === reported || undefined}>
                <div className={styles.cardFields}>
                  <Field label={t('cardEditor.front', { n: ci + 1 })}>
                    {(p) => <textarea {...p} className={styles.textarea} rows={2} value={c.front} onChange={(e) => updateCard(s.key, c.id, { front: e.target.value })} />}
                  </Field>
                  <Field label={t('cardEditor.back', { n: ci + 1 })}>
                    {(p) => <textarea {...p} className={styles.textarea} rows={3} value={c.back} onChange={(e) => updateCard(s.key, c.id, { back: e.target.value })} />}
                  </Field>
                </div>
                {preview && (
                  <div className={styles.cardPreview}>
                    <Markdown source={c.front} images={resolveImage} />
                    <Markdown source={c.back} images={resolveImage} />
                  </div>
                )}
                <div className={styles.cardActions}>
                  {duplicates.has(normalizeText(c.front)) && (
                    <span className={styles.warn}>
                      <Copy size={14} aria-hidden="true" /> {t('cardEditor.duplicate')}
                    </span>
                  )}
                  {subtopics.length > 1 && (
                    <label className={styles.inlineSelect}>
                      {t('cardEditor.moveTo')}{' '}
                      <select value={s.key} onChange={(e) => moveCard(s.key, e.target.value, c)}>
                        {subtopics.map((o) => (
                          <option key={o.key} value={o.key}>
                            {o.title || t('cardEditor.subtopic')}
                          </option>
                        ))}
                      </select>
                    </label>
                  )}
                  <Button size="s" variant="ghost" icon={<Trash2 size={14} />} onClick={() => updateSubtopic(s.key, { cards: s.cards.filter((x) => x.id !== c.id) })}>
                    {t('cardEditor.deleteCard')}
                  </Button>
                </div>
              </li>
            ))}
          </ol>
          <Button size="s" icon={<Plus size={16} />} onClick={() => updateSubtopic(s.key, { cards: [...s.cards, { id: newCardId(takenCardIds()), front: '', back: '' }] })}>
            {t('cardEditor.addCard')}
          </Button>
        </section>
      ))}
      <Button
        icon={<Plus size={18} />}
        onClick={() => setSubtopics((l) => [...l, { key: `new-${Date.now()}`, id: '', fixed: false, title: t('cardEditor.newSubtopic', { n: l.length + 1 }), group: '', cards: [] }])}
      >
        {t('cardEditor.addSubtopic')}
      </Button>

      {publishing && repo && (
        <PublishDialog
          title={repo.editing ? t('cardEditor.prUpdate', { title: meta.title }) : t('cardEditor.prNew', { title: meta.title })}
          branchHint={`cards-${id}`}
          prepare={prepare}
          // Changes on main show as a conflict on pack.md; the pack is published as a whole.
          conflict={repo.editing && packSha ? { path: `content/flashcards/${id}/pack.md`, sha: packSha, mine: publishing } : undefined}
          link={`${location.origin}${location.pathname}#/flashcards/${id}`}
          onPublished={() => draft.discard()}
          onClose={() => setPublishing(undefined)}
        />
      )}
    </>
  );
}

function swap<T>(list: T[], a: number, b: number): T[] {
  const copy = [...list];
  [copy[a], copy[b]] = [copy[b]!, copy[a]!];
  return copy;
}
