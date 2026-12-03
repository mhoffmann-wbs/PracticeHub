import { GitPullRequest, Plus, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router';
import { NotFound } from '../../app/NotFound';
import { RequireInstructor } from '../../app/RequireInstructor';
import { usePageTitle } from '../../app/usePageTitle';
import { useVocabulary } from '../../catalog/useCatalog';
import { WithCatalog } from '../../catalog/WithCatalog';
import { slugify } from '../../content/markdown';
import type { Catalog, CatalogEntry } from '../../content/schema';
import { parseMaterialSource, serializeMaterial, type MaterialMeta } from '../../content/types/materialSource';
import type { Topic } from '../../content/vocabSchema';
import { ConnectGitHub, GitHubLoadError, NewTopicForm, useGitHubFile } from '../../publish/editorParts';
import type { FileChange, GitHub } from '../../publish/github';
import { PublishDialog } from '../../publish/PublishDialog';
import { useDraft } from '../../publish/useDraft';
import { topicsYamlAppend, validateContentFile } from '../../publish/validate';
import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { Checkbox, Field, FormError, Input, Select } from '../../ui/Field';
import { MarkdownHtml } from '../../ui/Markdown';
import { renderMarkdownDocument } from '../../ui/renderMarkdown';
import { Skeleton } from '../../ui/Skeleton';
import styles from './MaterialEditor.module.css';

/** Instructors: a new material page (/material/repo/new). */
export function RepoNewMaterialPage() {
  return (
    <RequireInstructor>
      <WithCatalog>{(catalog) => <MaterialEditor catalog={catalog} />}</WithCatalog>
    </RequireInstructor>
  );
}

/** Instructors: edit a material page (/material/:id/edit), starting from the file on main. */
export function RepoEditMaterialPage() {
  const { id } = useParams();
  return (
    <RequireInstructor>
      <WithCatalog>
        {(catalog) => {
          const entry = catalog.entries.find((e) => e.type === 'material' && e.id === id);
          return entry?.source ? <LoadMaterial catalog={catalog} entry={entry} /> : <NotFound />;
        }}
      </WithCatalog>
    </RequireInstructor>
  );
}

function LoadMaterial({ catalog, entry }: { catalog: Catalog; entry: CatalogEntry }) {
  const { t } = useTranslation();
  const path = `content/${entry.source}`;
  const file = useGitHubFile(path);
  if (file.status === 'connect') return <ConnectGitHub title={t('materialEditor.editTitle')} publisher={file.publisher} />;
  if (file.status === 'loading') return <Skeleton lines={8} />;
  if (file.status === 'error') return <GitHubLoadError path={path} error={file.error} retry={file.retry} />;
  return <MaterialEditor catalog={catalog} path={path} sha={file.sha} source={file.text} />;
}

const emptyMeta = (course?: string): MaterialMeta => ({ id: '', title: '', courses: course ? [course] : [], topics: [], visibility: 'public', authors: [], pinned: false });

function MaterialEditor({ catalog, path, sha: loadedSha, source }: { catalog: Catalog; path?: string; sha?: string; source?: string }) {
  const { t } = useTranslation();
  const vocab = useVocabulary(catalog);
  const editing = path !== undefined;
  const initial = useMemo(() => {
    if (!source) return { meta: emptyMeta(vocab.courses[0]?.id), body: '' };
    const parsed = parseMaterialSource(source);
    return { meta: parsed.meta ?? emptyMeta(), body: parsed.body };
  }, [source, vocab.courses]);
  const [meta, setMetaState] = useState(initial.meta);
  const [body, setBody] = useState(initial.body);
  const [customId, setCustomId] = useState<string | undefined>(editing ? initial.meta.id : undefined);
  const [newTopics, setNewTopics] = useState<Topic[]>([]);
  const [issues, setIssues] = useState<string[]>([]);
  const [sha, setSha] = useState(loadedSha);
  const [publishing, setPublishing] = useState<string>();
  const title = editing ? t('materialEditor.editTitle') : t('materialEditor.newTitle');
  usePageTitle(title);

  const id = customId ?? slugify(meta.title);
  const text = serializeMaterial({ ...meta, id }, body);
  const [pristine] = useState(() => serializeMaterial({ ...initial.meta, id: initial.meta.id || slugify(initial.meta.title) }, initial.body));
  const draft = useDraft(`material:${path ?? 'new'}`, text, pristine);
  const preview = useMemo(() => renderMarkdownDocument(body), [body]);

  const setMeta = (patch: Partial<MaterialMeta>) => setMetaState((m) => ({ ...m, ...patch }));
  const toggle = (list: string[], value: string, on: boolean) => (on ? [...new Set([...list, value])] : list.filter((x) => x !== value));
  const allTopics = [...vocab.topics, ...newTopics.map((tp) => ({ id: tp.id, name: tp.name.en, courses: tp.courses }))];
  const filePath = path ?? `content/materials/${id}.md`;

  const restore = (next: string) => {
    const parsed = parseMaterialSource(next);
    if (parsed.meta) setMetaState(parsed.meta);
    setBody(parsed.body);
  };

  const publish = () => {
    const problems: string[] = [];
    if (!meta.title.trim()) problems.push(t('editor.needsTitle'));
    if (!meta.courses.length) problems.push(t('editor.needsCourse'));
    if (!problems.length) {
      problems.push(
        ...validateContentFile(filePath, text, catalog, newTopics)
          .filter((i) => i.severity === 'error')
          .map((i) => (i.line ? t('editor.lineIssue', { line: i.line, message: i.message }) : i.message)),
      );
    }
    setIssues(problems);
    if (!problems.length) setPublishing(text);
  };

  const prepare = async (github: GitHub, login: string) => {
    const authors = meta.authors.includes(login) ? meta.authors : [...meta.authors, login];
    const files: FileChange[] = [{ path: filePath, content: serializeMaterial({ ...meta, id, authors }, body) }];
    const changes = [editing ? `Material page "${meta.title}" updated.` : `New material page "${meta.title}".`];
    if (newTopics.length) {
      const topics = await github.getFile('content/topics.yml');
      files.push({ path: 'content/topics.yml', content: topicsYamlAppend(topics?.text ?? '', newTopics) });
      changes.push(`New topic(s): ${newTopics.map((tp) => tp.id).join(', ')}.`);
    }
    return { files, changes };
  };

  return (
    <>
      <Link to={editing ? `/material/${initial.meta.id}` : '/material'} className={styles.back}>
        ← {t('material.back')}
      </Link>
      <div className={styles.header}>
        <h1>{title}</h1>
        <Button variant="primary" icon={<GitPullRequest size={18} />} onClick={publish}>
          {t('editor.publish')}
        </Button>
      </div>
      <p className={styles.hint}>{t('editor.repoHint')}</p>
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
        {issues.length > 0 && (
          <ul>
            {issues.map((i) => (
              <li key={i}>{i}</li>
            ))}
          </ul>
        )}
      </FormError>

      <Card as="section" className={styles.details} aria-label={t('editor.details')}>
        <Field label={t('editor.title')}>{(p) => <Input {...p} value={meta.title} onChange={(e) => setMeta({ title: e.target.value })} />}</Field>
        <Field label={t('editor.id')} hint={editing ? t('editor.idFixed') : t('editor.idHint')}>
          {(p) => <Input {...p} value={id} readOnly={editing} onChange={(e) => setCustomId(slugify(e.target.value) || undefined)} />}
        </Field>
        <Field label={t('editor.description')}>{(p) => <Input {...p} value={meta.description ?? ''} onChange={(e) => setMeta({ description: e.target.value || undefined })} />}</Field>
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
            <p key={tp.id} className={styles.hint}>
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
          <Field label={t('materialEditor.order')} hint={t('materialEditor.orderHint')}>
            {(p) => <Input {...p} type="number" value={meta.order ?? ''} onChange={(e) => setMeta({ order: e.target.value === '' ? undefined : Math.round(Number(e.target.value)) })} />}
          </Field>
          <Field label={t('editor.visibility')}>
            {(p) => (
              <Select {...p} value={meta.visibility} onChange={(e) => setMeta({ visibility: e.target.value as 'public' | 'hidden' })}>
                <option value="public">{t('editor.public')}</option>
                <option value="hidden">{t('editor.hidden')}</option>
              </Select>
            )}
          </Field>
        </div>
        <Checkbox checked={meta.pinned} onChange={(e) => setMeta({ pinned: e.target.checked })} label={t('materialEditor.pinned')} />
      </Card>

      <div className={styles.split}>
        <section>
          <Field label={t('materialEditor.text')} hint={t('materialEditor.textHint')}>
            {(p) => <textarea {...p} className={styles.source} spellCheck value={body} onChange={(e) => setBody(e.target.value)} />}
          </Field>
          <LinkCardHelper onInsert={(snippet) => setBody((b) => `${b.replace(/\s*$/, '')}\n\n${snippet}\n`)} />
        </section>
        <section aria-label={t('materialEditor.preview')} className={styles.preview}>
          <h2 className={styles.previewTitle}>{t('materialEditor.preview')}</h2>
          <MarkdownHtml html={preview.html} />
        </section>
      </div>

      {publishing && (
        <PublishDialog
          title={editing ? t('materialEditor.prUpdate', { title: meta.title }) : t('materialEditor.prNew', { title: meta.title })}
          branchHint={`material-${id}`}
          prepare={prepare}
          conflict={path && sha ? { path, sha, mine: publishing } : undefined}
          link={`${location.origin}${location.pathname}#/material/${id}`}
          onUseMain={(mainText, mainSha) => {
            restore(mainText);
            setSha(mainSha);
          }}
          onPublished={() => draft.discard()}
          onClose={() => setPublishing(undefined)}
        />
      )}
    </>
  );
}

/** Builds a link card snippet: a link alone in a paragraph, with a description on the next line. */
function LinkCardHelper({ onInsert }: { onInsert: (snippet: string) => void }) {
  const { t } = useTranslation();
  const [url, setUrl] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const valid = /^https?:\/\/\S+$/.test(url.trim()) && title.trim();
  return (
    <fieldset className={styles.helper}>
      <legend>{t('materialEditor.linkCard')}</legend>
      <div className={styles.row}>
        <Field label={t('materialEditor.url')}>{(p) => <Input {...p} type="url" placeholder="https://" value={url} onChange={(e) => setUrl(e.target.value)} />}</Field>
        <Field label={t('materialEditor.linkTitle')}>{(p) => <Input {...p} value={title} onChange={(e) => setTitle(e.target.value)} />}</Field>
      </div>
      <Field label={t('materialEditor.linkDescription')}>{(p) => <Input {...p} value={description} onChange={(e) => setDescription(e.target.value)} />}</Field>
      <div>
        <Button
          size="s"
          icon={<Plus size={14} />}
          disabled={!valid}
          onClick={() => {
            onInsert(`[${title.trim().replace(/[[\]]/g, '')}](${url.trim()})${description.trim() ? `\n${description.trim()}` : ''}`);
            setUrl('');
            setTitle('');
            setDescription('');
          }}
        >
          {t('materialEditor.insertCard')}
        </Button>
      </div>
    </fieldset>
  );
}
