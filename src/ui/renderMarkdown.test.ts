import { describe, expect, it } from 'vitest';
import { renderMarkdown } from './renderMarkdown';

describe('renderMarkdown', () => {
  it('escapes raw HTML', () => {
    const html = renderMarkdown('<script>alert(1)</script> <img src=x onerror=alert(1)>');
    expect(html).not.toContain('<script');
    expect(html).not.toContain('<img');
  });

  it('drops javascript: links', () => {
    expect(renderMarkdown('[x](javascript:alert(1))')).not.toContain('href="javascript:');
  });

  it('opens external links in a new tab', () => {
    expect(renderMarkdown('[docs](https://pandas.pydata.org)')).toContain('target="_blank" rel="noopener noreferrer"');
  });

  it('highlights known languages', () => {
    expect(renderMarkdown('```sql\nSELECT 1;\n```')).toContain('hljs-keyword');
  });
});
