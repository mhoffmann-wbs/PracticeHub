import type { BuiltItem, ContentTypeDef, SourceFile } from '../contentType.ts';
import { addMissingFrontMatterId, addMissingHeadingIds } from '../ids.ts';
import { isImagePath } from '../images.ts';
import { newQuestionId } from '../quiz/ids.ts';
import { checkQuizImages, QUIZ_IMAGES_DIR, quizImagesDir } from '../quiz/images.ts';
import type { Issue } from '../issues.ts';
import { plainText } from '../markdown.ts';
import { isAnswerable } from '../quiz/model.ts';
import { parseQuiz } from '../quiz/parse.ts';
import { splitQuiz } from '../quiz/split.ts';
import { translationMismatches, withOriginalIds } from '../quiz/translation.ts';

// Quizzes: one Markdown file per quiz in content/quizzes/ (format: content/README.md). The build
// writes the quiz without answers (quiz/<id>.json) and the answer key (quiz/<id>.key.json). A
// quiz's images are in quizzes/images/<id>/ and published at quiz/<id>/images/<name>.

const EXCERPT_LENGTH = 1500;

export const quizType: ContentTypeDef = {
  type: 'quiz',
  dir: 'quizzes',
  build(files, ctx) {
    const issues: Issue[] = [];
    const items: BuiltItem[] = [];
    const courseIds = new Set(ctx.vocab.courses.map((c) => c.id));
    const topicIds = new Set(ctx.vocab.topics.map((t) => t.id));

    // Images by quiz id (quizzes/images/<id>/<name>).
    const images = new Map<string, SourceFile[]>();
    const quizFiles: SourceFile[] = [];
    for (const file of files) {
      const parts = file.path.split('/');
      if (parts[1] === QUIZ_IMAGES_DIR && parts.length === 4 && isImagePath(file.path)) images.set(parts[2]!, [...(images.get(parts[2]!) ?? []), file]);
      else quizFiles.push(file);
    }
    const quizIds = new Set<string>();

    const parsedFiles = quizFiles.flatMap((file) => {
      if (file.path.endsWith('.md')) return [{ file, parsed: parseQuiz(file.text, file.path) }];
      issues.push({ severity: 'warning', file: file.path, message: 'ignored: quizzes are .md files' });
      return [];
    });
    // Translations are checked against their original and take its option ids (when the original is in this build).
    const originals = new Map(parsedFiles.flatMap(({ parsed }) => (parsed.quiz && !parsed.quiz.meta.translationOf ? [[parsed.quiz.meta.id, parsed.quiz]] : [])));

    for (const { file, parsed } of parsedFiles) {
      issues.push(...parsed.issues);
      const { quiz: source, lineOf } = parsed;
      if (!source || !lineOf) continue;
      let quiz = source;
      quizIds.add(quiz.meta.id);
      const own = images.get(quiz.meta.id) ?? [];

      const before = issues.length;
      quiz.meta.courses.forEach((c, i) => {
        if (!courseIds.has(c)) issues.push({ severity: 'error', file: file.path, line: lineOf(['courses', i]), message: `unknown course "${c}" (see courses.yml)` });
      });
      quiz.meta.topics.forEach((t, i) => {
        if (!topicIds.has(t)) issues.push({ severity: 'error', file: file.path, line: lineOf(['topics', i]), message: `unknown topic "${t}" (add it to topics.yml)` });
      });
      if (quiz.meta.set && !ctx.vocab.sets.some((st) => st.id === quiz.meta.set)) {
        issues.push({ severity: 'error', file: file.path, line: lineOf(['set']), message: `unknown set "${quiz.meta.set}" (add it to sets.yml)` });
      }
      if (quiz.meta.translationOf === quiz.meta.id) {
        issues.push({ severity: 'error', file: file.path, line: lineOf(['translationOf']), message: 'translationOf: a quiz cannot translate itself' });
      }
      for (const q of quiz.questions) {
        for (const t of q.topics ?? []) {
          if (!topicIds.has(t)) issues.push({ severity: 'error', file: file.path, message: `question ${q.id}: unknown topic "${t}" (add it to topics.yml)` });
        }
      }
      if (quiz.questions.length && quiz.questions.every((q) => q.hidden)) {
        issues.push({ severity: 'error', file: file.path, message: 'every question is hidden: students would get an empty quiz' });
      }
      issues.push(...checkQuizImages(quiz, own.map((f) => ({ path: f.path, size: f.bytes?.length })), file.path));
      const original = quiz.meta.translationOf ? originals.get(quiz.meta.translationOf) : undefined;
      if (original) {
        const mismatches = translationMismatches(original, quiz);
        for (const message of mismatches) issues.push({ severity: 'error', file: file.path, message: `translation of "${original.meta.id}": ${message}` });
        if (!mismatches.length) quiz = withOriginalIds(original, quiz);
      }
      if (issues.slice(before).some((i) => i.severity === 'error')) continue;

      const lang = quiz.meta.lang ?? ctx.vocab.site.defaultLanguage;
      const folder = `${quizImagesDir(quiz.meta.id)}/`;
      const names = own.map((f) => f.path.slice(folder.length)).sort();
      const { item, key } = splitQuiz(quiz, lang, names);
      // Counts, time and search text follow what students get (hidden questions left out).
      const shown = quiz.questions.filter((q) => !q.hidden);
      const answerable = shown.filter(isAnswerable).length;
      items.push({
        file: file.path,
        idLine: lineOf(['id']),
        item,
        extra: { key },
        entry: {
          key: item.key,
          type: 'quiz',
          id: quiz.meta.id,
          title: quiz.meta.title,
          description: quiz.meta.description,
          courses: quiz.meta.courses,
          topics: quiz.meta.topics,
          lang,
          visibility: quiz.meta.visibility,
          excerpt: plainText([quiz.intro, ...shown.map((q) => q.title)].join('\n')).slice(0, EXCERPT_LENGTH),
          count: answerable,
          minutes: Math.max(1, Math.round(answerable * 0.5 + (shown.length - answerable) * 0.25)),
          source: file.path,
          set: quiz.meta.set,
          order: quiz.meta.order,
          translationOf: quiz.meta.translationOf,
        },
        // The editor checks images it knows only by name (no bytes): nothing to publish then.
        assets: Object.fromEntries(own.flatMap((f) => (f.bytes ? [[`quiz/${quiz.meta.id}/images/${f.path.slice(folder.length)}`, f.bytes]] : []))),
      });
    }
    for (const [id, own] of images) {
      if (!quizIds.has(id)) issues.push({ severity: 'warning', file: own[0]!.path, message: `ignored: no quiz with id "${id}" for ${quizImagesDir(id)}/` });
    }
    return { items, issues };
  },
  addIds(text, path) {
    const withId = addMissingFrontMatterId(text, path) ?? text;
    return addMissingHeadingIds(withId, newQuestionId) ?? (withId === text ? undefined : withId);
  },
};
