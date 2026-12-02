import { describe, expect, it } from 'vitest';
import { renderMarkdown, renderMarkdownDocument } from './renderMarkdown';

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

  it('resolves relative image paths with the given resolver and leaves absolute ones', () => {
    const resolve = (src: string) => `/base/content/cards/p/${src}`;
    expect(renderMarkdown('![VPC](images/vpc.png)', resolve)).toContain('src="/base/content/cards/p/images/vpc.png"');
    expect(renderMarkdown('![x](https://example.com/a.png)', resolve)).toContain('src="https://example.com/a.png"');
    expect(renderMarkdown('![VPC](images/vpc.png)')).toContain('src="images/vpc.png"');
  });

  it('highlights known languages', () => {
    expect(renderMarkdown('```sql\nSELECT 1;\n```')).toContain('hljs-keyword');
  });
});

describe('renderMarkdownDocument', () => {
  it('gives h2/h3 unique ids and collects them as a table of contents', () => {
    const { html, toc } = renderMarkdownDocument('## Setup\n\ntext\n\n### Details\n\n## Setup\n');
    expect(toc).toEqual([
      { level: 2, text: 'Setup', id: 'h-setup' },
      { level: 3, text: 'Details', id: 'h-details' },
      { level: 2, text: 'Setup', id: 'h-setup-1' },
    ]);
    expect(html).toContain('<h2 id="h-setup">');
  });

  it('turns a standalone external link with a following line into a link card', () => {
    const { html } = renderMarkdownDocument('[StatLab](https://www.example.org/lab/)\nA lab ([repo](https://github.com/x/y)).');
    expect(html).toContain('<div class="link-card">');
    expect(html).toContain('class="link-card-title" href="https://www.example.org/lab/"');
    expect(html).toContain('<span class="link-card-domain">example.org</span>');
    expect(html).toContain('<div class="link-card-description">A lab (<a href="https://github.com/x/y" target="_blank"');
  });

  it('leaves links inside text, lists and internal links alone', () => {
    for (const source of ['See [docs](https://example.org) here.', '- [docs](https://example.org)', '[home](#/material)']) {
      expect(renderMarkdownDocument(source).html).not.toContain('link-card');
    }
  });
});
