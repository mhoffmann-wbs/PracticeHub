import type { TFunction } from 'i18next';
import { Plus, Save } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation, useNavigate, useParams } from 'react-router';
import { NotFound } from '../../../app/NotFound';
import { usePageTitle } from '../../../app/usePageTitle';
import { useVocabulary } from '../../../catalog/useCatalog';
import { WithCatalog } from '../../../catalog/WithCatalog';
import type { Issue } from '../../../content/issues';
import type { Quiz } from '../../../content/quiz/model';
import { parseQuiz } from '../../../content/quiz/parse';
import { serializeQuiz } from '../../../content/quiz/serialize';
import type { Catalog } from '../../../content/schema';
import { Button } from '../../../ui/Button';
import { Card } from '../../../ui/Card';
import { Checkbox, Field, FormError, Input, Select } from '../../../ui/Field';
import { useToast } from '../../../ui/Toast';
import { getMyQuiz, saveMyQuiz } from '../local';
import { QuizHeader } from '../QuizHeader';
import { emptyQuiz, idFromTitle, newQuestion } from './drafts';
import styles from './Editor.module.css';
import { QuestionEditor } from './QuestionEditor';

/** Editor for own quizzes: /quizzes/mine/new (optionally with an imported draft) and /quizzes/mine/:id/edit. */
export function EditorPage() {
  const { quizId } = useParams();
  const location = useLocation();
  const draft = (location.state as { source?: string; warnings?: string[] } | null) ?? {};
  const stored = quizId ? getMyQuiz(quizId) : undefined;
  if (quizId && !stored) return <NotFound />;
  return (
    <WithCatalog>
      {(catalog) => <Editor key={quizId ?? 'new'} catalog={catalog} quizId={quizId} source={stored?.source ?? draft.source} warnings={draft.warnings ?? []} />}
    </WithCatalog>
  );
}

function Editor({ catalog, quizId, source, warnings }: { catalog: Catalog; quizId?: string; source?: string; warnings: string[] }) {
  const { t } = useTranslation();
  const toast = useToast();
  const navigate = useNavigate();
  const vocab = useVocabulary(catalog);
  const initial = useMemo(() => {
    if (!source) return { quiz: emptyQuiz(vocab.courses[0]?.id), text: '' };
    const parsed = parseQuiz(source, 'quiz.md', { draft: true });
    return { quiz: parsed.quiz, text: source };
  }, [source, vocab.courses]);

  // The form edits `quiz`; the Markdown tab edits `text`. Without a valid quiz, only Markdown works.
  const [view, setView] = useState<'form' | 'markdown'>(initial.quiz ? 'form' : 'markdown');
  const [quiz, setQuiz] = useState<Quiz | undefined>(initial.quiz);
  const [text, setText] = useState(initial.text);
  const [issues, setIssues] = useState<string[]>([]);
  usePageTitle(quizId ? t('editor.editTitle') : t('editor.newTitle'));
  const lineMessage = (issue: Issue) => (issue.line ? t('editor.lineIssue', { line: issue.line, message: issue.message }) : issue.message);

  const toMarkdown = () => {
    if (quiz) setText(serializeQuiz(quiz));
    setIssues([]);
    setView('markdown');
  };
  const toForm = () => {
    const parsed = parseQuiz(text, 'quiz.md', { draft: true });
    if (!parsed.quiz) return setIssues(parsed.issues.map(lineMessage));
    setQuiz(parsed.quiz);
    setIssues([]);
    setView('form');
  };

  const save = () => {
    const sourceText = view === 'form' && quiz ? serializeQuiz({ ...quiz, meta: { ...quiz.meta, id: idFromTitle(quiz.meta.title) } }) : text;
    const parsed = parseQuiz(sourceText, 'quiz.md', { draft: true });
    const problems = [...parsed.issues.filter((i) => i.severity === 'error').map(lineMessage), ...vocabularyProblems(parsed.quiz, catalog, t)];
    if (!parsed.quiz?.meta.title.trim()) problems.unshift(t('editor.needsTitle'));
    if (problems.length) return setIssues(problems);
    const id = saveMyQuiz(sourceText, quizId);
    toast(t('quiz.saved'), 'success');
    navigate(`/quizzes/mine/${id}`);
  };

  const setMeta = (patch: Partial<Quiz['meta']>) => quiz && setQuiz({ ...quiz, meta: { ...quiz.meta, ...patch } });
  const toggle = (list: string[], id: string, on: boolean) => (on ? [...new Set([...list, id])] : list.filter((x) => x !== id));

  return (
    <>
      <QuizHeader
        title={quizId ? t('editor.editTitle') : t('editor.newTitle')}
        backTo={quizId ? `/quizzes/mine/${quizId}` : '/quizzes?tab=mine'}
        actions={
          <Button variant="primary" icon={<Save size={18} />} onClick={save}>
            {t('editor.save')}
          </Button>
        }
      />
      {warnings.length > 0 && (
        <ul className={styles.warnings}>
          {warnings.map((w) => (
            <li key={w}>{w}</li>
          ))}
        </ul>
      )}
      <div role="tablist" aria-label={t('editor.view')} className="tabs">
        <button type="button" role="tab" aria-selected={view === 'form'} onClick={() => view !== 'form' && toForm()}>
          {t('editor.form')}
        </button>
        <button type="button" role="tab" aria-selected={view === 'markdown'} onClick={() => view !== 'markdown' && toMarkdown()}>
          {t('editor.markdown')}
        </button>
      </div>
      <FormError>
        {issues.length > 0 && (
          <ul className={styles.issues}>
            {issues.map((i) => (
              <li key={i}>{i}</li>
            ))}
          </ul>
        )}
      </FormError>

      {view === 'markdown' || !quiz ? (
        <Field label={t('editor.markdownLabel')} hint={t('editor.markdownHint')}>
          {(p) => <textarea {...p} className={styles.source} spellCheck={false} value={text} onChange={(e) => setText(e.target.value)} />}
        </Field>
      ) : (
        <div className={styles.form}>
          <Card as="section" aria-label={t('editor.details')}>
            <Field label={t('editor.title')}>{(p) => <Input {...p} value={quiz.meta.title} onChange={(e) => setMeta({ title: e.target.value })} />}</Field>
            <Field label={t('editor.description')}>
              {(p) => <Input {...p} value={quiz.meta.description ?? ''} onChange={(e) => setMeta({ description: e.target.value || undefined })} />}
            </Field>
            <fieldset className={styles.fieldset}>
              <legend>{t('catalog.filter.course')}</legend>
              <div className={styles.checks}>
                {vocab.courses.map((c) => (
                  <Checkbox key={c.id} label={c.name} checked={quiz.meta.courses.includes(c.id)} onChange={(e) => setMeta({ courses: toggle(quiz.meta.courses, c.id, e.target.checked) })} />
                ))}
              </div>
            </fieldset>
            <fieldset className={styles.fieldset}>
              <legend>{t('catalog.filter.topic')}</legend>
              <div className={styles.checks}>
                {vocab.topics.map((tp) => (
                  <Checkbox key={tp.id} label={tp.name} checked={quiz.meta.topics.includes(tp.id)} onChange={(e) => setMeta({ topics: toggle(quiz.meta.topics, tp.id, e.target.checked) })} />
                ))}
              </div>
            </fieldset>
            <div className={styles.row}>
              <Field label={t('catalog.filter.lang')}>
                {(p) => (
                  <Select {...p} value={quiz.meta.lang ?? ''} onChange={(e) => setMeta({ lang: (e.target.value || undefined) as 'en' | 'de' | undefined })}>
                    <option value="">{t('editor.langDefault')}</option>
                    <option value="en">{t('language.en')}</option>
                    <option value="de">{t('language.de')}</option>
                  </Select>
                )}
              </Field>
              <Field label={t('editor.passPercent')}>
                {(p) => (
                  <Input
                    {...p}
                    type="number"
                    min={0}
                    max={100}
                    value={quiz.meta.passPercent ?? ''}
                    onChange={(e) => setMeta({ passPercent: e.target.value === '' ? undefined : Math.max(0, Math.min(100, Number(e.target.value))) })}
                  />
                )}
              </Field>
            </div>
            <Field label={t('editor.intro')}>
              {(p) => <textarea {...p} className={styles.textarea} rows={2} value={quiz.intro} onChange={(e) => setQuiz({ ...quiz, intro: e.target.value })} />}
            </Field>
          </Card>

          <ol className={styles.questions}>
            {quiz.questions.map((q, i) => (
              <QuestionEditor
                key={q.id}
                question={q}
                index={i}
                count={quiz.questions.length}
                onChange={(next) => setQuiz({ ...quiz, questions: quiz.questions.map((x) => (x.id === q.id ? next : x)) })}
                onDelete={() => setQuiz({ ...quiz, questions: quiz.questions.filter((x) => x.id !== q.id) })}
                onMove={(delta) => {
                  const next = [...quiz.questions];
                  const [moved] = next.splice(i, 1);
                  next.splice(i + delta, 0, moved!);
                  setQuiz({ ...quiz, questions: next });
                }}
              />
            ))}
          </ol>
          <Button icon={<Plus size={18} />} onClick={() => setQuiz({ ...quiz, questions: [...quiz.questions, newQuestion('single', new Set(quiz.questions.map((q) => q.id)))] })}>
            {t('editor.addQuestion')}
          </Button>
        </div>
      )}
    </>
  );
}


/** Courses and topics must exist, like for repo quizzes (the content build would reject them). */
function vocabularyProblems(quiz: Quiz | undefined, catalog: Catalog, t: TFunction): string[] {
  if (!quiz) return [];
  const problems: string[] = [];
  if (!quiz.meta.courses.length) problems.push(t('editor.needsCourse'));
  const courses = new Set(catalog.courses.map((c) => c.id));
  const topics = new Set(catalog.topics.map((tp) => tp.id));
  for (const c of quiz.meta.courses) if (!courses.has(c)) problems.push(t('editor.unknownCourse', { id: c }));
  for (const tp of [...quiz.meta.topics, ...quiz.questions.flatMap((q) => q.topics ?? [])]) if (!topics.has(tp)) problems.push(t('editor.unknownTopic', { id: tp }));
  return problems;
}
