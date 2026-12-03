import type { BuiltItem, ContentTypeDef } from '../contentType.ts';
import { addMissingFrontMatterId, addMissingHeadingIds } from '../ids.ts';
import { newQuestionId } from '../quiz/ids.ts';
import type { Issue } from '../issues.ts';
import { plainText } from '../markdown.ts';
import { isAnswerable } from '../quiz/model.ts';
import { parseQuiz } from '../quiz/parse.ts';
import { splitQuiz } from '../quiz/split.ts';

// Quizzes: one Markdown file per quiz in content/quizzes/ (format: content/README.md). The build
// writes the quiz without answers (quiz/<id>.json) and the answer key (quiz/<id>.key.json).

const EXCERPT_LENGTH = 1500;

export const quizType: ContentTypeDef = {
  type: 'quiz',
  dir: 'quizzes',
  build(files, ctx) {
    const issues: Issue[] = [];
    const items: BuiltItem[] = [];
    const courseIds = new Set(ctx.vocab.courses.map((c) => c.id));
    const topicIds = new Set(ctx.vocab.topics.map((t) => t.id));

    for (const file of files) {
      if (!file.path.endsWith('.md')) {
        issues.push({ severity: 'warning', file: file.path, message: 'ignored: quizzes are .md files' });
        continue;
      }
      const parsed = parseQuiz(file.text, file.path);
      issues.push(...parsed.issues);
      const { quiz, lineOf } = parsed;
      if (!quiz || !lineOf) continue;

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
      if (issues.length > before) continue;

      const lang = quiz.meta.lang ?? ctx.vocab.site.defaultLanguage;
      const { item, key } = splitQuiz(quiz, lang);
      const answerable = quiz.questions.filter(isAnswerable).length;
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
          excerpt: plainText([quiz.intro, ...quiz.questions.map((q) => q.title)].join('\n')).slice(0, EXCERPT_LENGTH),
          count: answerable,
          minutes: Math.max(1, Math.round(answerable * 0.5 + (quiz.questions.length - answerable) * 0.25)),
          source: file.path,
          set: quiz.meta.set,
          order: quiz.meta.order,
          translationOf: quiz.meta.translationOf,
        },
      });
    }
    return { items, issues };
  },
  addIds(text, path) {
    const withId = addMissingFrontMatterId(text, path) ?? text;
    return addMissingHeadingIds(withId, newQuestionId) ?? (withId === text ? undefined : withId);
  },
};
