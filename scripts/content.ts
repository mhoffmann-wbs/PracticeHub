// Content tooling:
//   node scripts/content.ts check   validate content/ (CI runs this); exit code 1 on errors
//   node scripts/content.ts ids     add missing ids to content files in place
import { writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { buildContent } from '../src/content/build.ts';
import { addMissingFrontMatterId } from '../src/content/ids.ts';
import { formatIssue, hasErrors } from '../src/content/issues.ts';
import { contentTypes } from '../src/content/types/index.ts';
import { readContentFiles } from './contentFiles.ts';
import { buildDatasetAssets } from './datasets.ts';

const CONTENT_DIR = resolve('content');
const command = process.argv[2];

if (command === 'check') {
  const files = readContentFiles(CONTENT_DIR);
  const { issues, catalog } = buildContent(files);
  issues.push(...(await buildDatasetAssets(files)).issues);
  for (const issue of issues) console.log(formatIssue(issue));
  const errors = issues.filter((i) => i.severity === 'error').length;
  console.log(`${catalog?.entries.length ?? 0} items, ${errors} errors, ${issues.length - errors} warnings`);
  process.exit(hasErrors(issues) ? 1 : 0);
} else if (command === 'ids') {
  let changed = 0;
  for (const file of readContentFiles(CONTENT_DIR)) {
    const type = contentTypes.find((t) => file.path.startsWith(`${t.dir}/`));
    if (!type || !file.path.endsWith('.md')) continue;
    const updated = type.addIds ? type.addIds(file.text, file.path) : addMissingFrontMatterId(file.text, file.path);
    if (updated === undefined) continue;
    writeFileSync(join(CONTENT_DIR, file.path), updated);
    console.log(`added id: ${file.path}`);
    changed++;
  }
  console.log(changed ? `${changed} files updated` : 'all ids present');
} else {
  console.error('usage: node scripts/content.ts check|ids');
  process.exit(2);
}
