import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { buildContent } from '../src/content/build.ts';
import { formatIssue } from '../src/content/issues.ts';
import { readContentFiles } from './contentFiles.ts';

// The frozen test content must stay valid too, or the end-to-end build fails for the wrong reason.
describe('test content (tests/fixtures/content)', () => {
  it('builds without errors', () => {
    const { issues } = buildContent(readContentFiles(resolve('tests/fixtures/content')));
    expect(issues.filter((i) => i.severity === 'error').map(formatIssue)).toEqual([]);
  });
});
