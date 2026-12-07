// Converts a Mentimeter results export into a quiz file in the repo format:
//   npm run import:mentimeter -- export.xlsx content/quizzes/my-quiz.md --title "My quiz" [--strip-hints]
// Then fill in courses and topics and run `npm run content:check`.
import { readFileSync, writeFileSync } from 'node:fs';
import { importMentimeter } from '../src/content/importers/mentimeter.ts';
import { readWorkbook } from '../src/content/importers/xlsx.ts';
import { serializeQuiz } from '../src/content/quiz/serialize.ts';

const args = process.argv.slice(2);
const flag = (name: string) => {
  const i = args.indexOf(name);
  return i >= 0 ? args.splice(i, 2)[1] : undefined;
};
const title = flag('--title');
const stripHints = args.includes('--strip-hints') && !!args.splice(args.indexOf('--strip-hints'), 1);
const [input, output] = args;
if (!input) {
  console.error('usage: npm run import:mentimeter -- <export.xlsx> [out.md] [--title "Title"] [--strip-hints]');
  process.exit(2);
}

const { quiz, warnings } = importMentimeter(await readWorkbook(readFileSync(input)), { title, stripHints });
warnings.forEach((w) => console.warn(`warning: ${w}`));
// New library content starts hidden: share it with batches or make it public.
const text = serializeQuiz({ ...quiz, meta: { ...quiz.meta, visibility: 'hidden' } });
if (output) {
  writeFileSync(output, text);
  console.log(`wrote ${output} (${quiz.questions.length} questions); now set its courses and topics`);
} else process.stdout.write(text);
