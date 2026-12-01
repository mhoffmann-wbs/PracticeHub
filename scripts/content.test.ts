import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { buildContent } from '../src/content/build.ts';
import { formatIssue } from '../src/content/issues.ts';
import { readContentFiles } from './contentFiles.ts';

// The content committed in content/ must always build cleanly (CI also runs `npm run content:check`).
describe('repository content', () => {
  it('builds without errors or warnings', () => {
    const { issues, catalog } = buildContent(readContentFiles(resolve('content')));
    expect(issues.map(formatIssue)).toEqual([]);
    expect(catalog?.entries.length).toBeGreaterThan(0);
  });
});
