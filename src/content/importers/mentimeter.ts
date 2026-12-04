import { optionId, newQuestionId } from '../quiz/ids.ts';
import type { Question, Quiz } from '../quiz/model.ts';
import { slugify } from '../markdown.ts';

// Mentimeter results export (.xlsx) → quiz draft. The format is described in
// docs/plan/05-quizzes-self-paced.md; the fixture is tests/fixtures/quizzes/mentimeter-uml.xlsx.
// This part works on plain rows so it runs anywhere; readMentimeterFile() reads the workbook.

export type Rows = string[][];

export interface MentimeterImport {
  quiz: Quiz;
  warnings: string[];
}

export interface MentimeterOptions {
  /** Quiz title (and id); defaults to "Imported quiz". */
  title?: string;
  /** Remove "(choose one)" / "(choose all that apply)" from question texts. */
  stripHints?: boolean;
}

// "(choose one)", "(Select all that apply)", or after the question: "Choose One", a cut-off "Choose".
const HINT = /\s*\((?:choose one|(?:choose|select) all that apply)\)\s*$|(?<=[?.:])\s*(?:choose one|(?:choose|select) all that apply|choose)\.?\s*$/i;
const BLOCK = /^(Question|Slide)\s+\d+$/;

const clean = (cell: unknown) =>
  String(cell ?? '')
    .replace(/\u00a0/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

interface Block {
  type: string;
  text: string;
  choices: { text: string; correct?: boolean }[];
}

function readBlocks(rows: Rows): Block[] {
  const blocks: Block[] = [];
  let current: Block | undefined;
  let inChoices = false;
  for (const raw of rows) {
    const row = raw.map(clean);
    const [first = '', second = '', third = ''] = row;
    if (BLOCK.test(first)) {
      current = { type: '', text: '', choices: [] };
      blocks.push(current);
      inChoices = false;
      continue;
    }
    if (!current) continue;
    if (!first && !second) {
      inChoices = false;
      continue;
    }
    if (inChoices) {
      current.choices.push({ text: first, correct: third ? third.toLowerCase() === 'true' : undefined });
    } else if (first === 'Type') current.type = second.toLowerCase();
    else if (first === 'Question' || first === 'Title') current.text = second;
    else if (first === 'Choices') inChoices = true;
  }
  return blocks;
}

export function importMentimeter(sheets: Record<string, Rows>, options: MentimeterOptions = {}): MentimeterImport {
  const warnings: string[] = [];
  // Each session sheet repeats the questions; take the one with the most of them.
  const sessions = Object.entries(sheets).filter(([name]) => name.toLowerCase() !== 'voters');
  const perSession = sessions.map(([, rows]) => readBlocks(rows));
  const blocks = [...perSession].sort((a, b) => b.length - a.length)[0] ?? [];
  // A session nobody voted in lists no choices ("No votes for this session"): take them from
  // the latest session that has the same question with choices, preferring the slide at the same
  // position (two slides can share a title but not their choices).
  const later = [...perSession].reverse();
  const same = (a: Block, b: Block | undefined) => !!b && b.type === a.type && b.text === a.text && b.choices.length > 0;
  blocks.forEach((block, i) => {
    if (block.choices.length) return;
    const other = later.map((s) => s[i]).find((b) => same(block, b)) ?? later.flat().find((b) => same(block, b));
    if (other) block.choices = other.choices;
  });
  if (!blocks.length) warnings.push('No questions found: is this a Mentimeter results export?');

  const taken = new Set<string>();
  const questions: Question[] = [];
  for (const block of blocks) {
    const title = options.stripHints ? block.text.replace(HINT, '') : block.text;
    const id = newQuestionId(taken);
    taken.add(id);
    const common = { id, title, body: '', points: 1 };
    switch (block.type) {
      case 'slide':
        if (title) questions.push({ ...common, type: 'info' });
        break;
      // `quiz` is Mentimeter's competition question: choices with exactly one correct answer.
      case 'quiz':
      case 'choices': {
        // Choices that read the same (ids ignore case) are merged, keeping the correct one. Excel
        // turns text such as `3e3` or `7.0` into numbers, so they can collide: say so.
        const opts: { id: string; text: string; correct: boolean }[] = [];
        for (const c of block.choices.filter((c) => c.text)) {
          const id = optionId(c.text);
          const twin = opts.find((o) => o.id === id);
          if (!twin) opts.push({ id, text: c.text, correct: c.correct ?? false });
          else if (twin.correct !== (c.correct ?? false)) {
            warnings.push(
              twin.text !== c.text
                ? `"${block.text}": choices that differ only in case are one choice; reword one of them.`
                : `"${block.text}": two choices read "${c.text}" and one of them is correct; check the choices (Excel may have changed one, e.g. 3e3 into 3000).`,
            );
            if (c.correct) Object.assign(twin, { text: c.text, correct: true });
          }
        }
        const correct = opts.filter((o) => o.correct).length;
        const multi = correct > 1 || /(?:choose|select) all that apply/i.test(block.text);
        if (opts.length < 2) {
          warnings.push(`Skipped "${block.text}": fewer than two choices.`);
          break;
        }
        questions.push({ ...common, type: multi ? 'multi' : 'single', options: opts, scoring: 'all' });
        break;
      }
      case 'wordcloud':
        questions.push({ ...common, type: 'wordcloud', max: 3 });
        break;
      case 'open':
        warnings.push(`"${block.text}" was an open question; imported as a one-word word cloud.`);
        questions.push({ ...common, type: 'wordcloud', max: 1 });
        break;
      case 'scales':
        questions.push({ ...common, type: 'scale', min: 1, max: 5 });
        break;
      case 'ranking':
        if (block.choices.length >= 2) {
          questions.push({ ...common, type: 'rank', items: block.choices.map((c) => ({ id: optionId(c.text), text: c.text })), ordered: false, scoring: 'all' });
        } else warnings.push(`Skipped ranking "${block.text}": no items in the export.`);
        break;
      default:
        warnings.push(`Skipped "${block.text || block.type}": Mentimeter type "${block.type}" isn't supported.`);
    }
  }

  const title = options.title?.trim() || 'Imported quiz';
  return {
    quiz: {
      meta: {
        id: slugify(title) || 'imported-quiz',
        title,
        courses: [],
        topics: [],
        visibility: 'public',
        authors: [],
        modes: ['self', 'timed', 'live'],
        shuffleOptions: true,
        timePerQuestion: 30,
      },
      intro: '',
      questions,
    },
    warnings,
  };
}
