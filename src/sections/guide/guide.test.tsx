import { render } from '@testing-library/react';
import { act } from 'react';
import { MemoryRouter } from 'react-router';
import { afterAll, describe, expect, it } from 'vitest';
import { sections } from '../../app/sections';
import i18n, { LANGUAGES } from '../../i18n';
import { EXAMPLE_MODULES, EXAMPLES, loadExamples } from './examples';
import { AUDIENCES, GUIDE, loadPage, pageFiles, pagePath } from './pages';
import { PDF_AUDIENCES, PDF_LANGUAGES } from './pdf';
import { guideLinks, parseGuidePage } from './parse';

// The tutorials must keep up with the app (docs/plan/33-tutorials.md): every page in both
// languages, the same examples in both, every example rendering, every section described.

const pages = AUDIENCES.flatMap((audience) => GUIDE[audience].map((page) => ({ audience, ...page })));

async function texts() {
  return Promise.all(
    LANGUAGES.flatMap((lang) => pages.map(async (p) => ({ lang, audience: p.audience, id: p.id, text: (await loadPage(lang, p.audience, p.id)) ?? '' }))),
  );
}

describe('parseGuidePage', () => {
  it('takes the title and splits examples out of the Markdown', () => {
    const page = parseGuidePage('# Flashcards\n\nIntro.\n\n::example flashcard-front\n\nMore.\n\n```\n::example not-this\n```\n');
    expect(page.title).toBe('Flashcards');
    expect(page.blocks).toEqual([
      { kind: 'markdown', source: 'Intro.' },
      { kind: 'example', id: 'flashcard-front' },
      { kind: 'markdown', source: 'More.\n\n```\n::example not-this\n```' },
    ]);
  });

  it('finds links to tutorial pages', () => {
    expect(guideLinks('See [cards](#/guide/students/flashcards) and [app](#/flashcards).')).toEqual([['students', 'flashcards']]);
  });
});

describe('tutorials', () => {
  it('have every page in every language, and no other files', () => {
    const expected = LANGUAGES.flatMap((lang) => pages.map((p) => pagePath(lang, p.audience, p.id)));
    expect(pageFiles().sort()).toEqual(expected.sort());
  });

  it('start with a title, link only to existing pages and use the same examples in both languages', async () => {
    const all = await texts();
    const exampleIds = (text: string) => parseGuidePage(text).blocks.flatMap((b) => (b.kind === 'example' ? [b.id] : []));
    for (const page of all) {
      const where = `${page.lang}/${page.audience}/${page.id}`;
      expect(parseGuidePage(page.text).title, where).not.toBe('');
      for (const id of exampleIds(page.text)) expect(EXAMPLES, `${where}: example ${id}`).toHaveProperty(id);
      for (const [audience, id] of guideLinks(page.text)) {
        expect(pages.some((p) => p.audience === audience && p.id === id), `${where}: link to ${audience}/${id}`).toBe(true);
      }
      const english = all.find((p) => p.lang === 'en' && p.audience === page.audience && p.id === page.id)!;
      expect(exampleIds(page.text), `${where}: examples as in English`).toEqual(exampleIds(english.text));
    }
  });

  it('are rendered as PDF files for every audience and language', () => {
    expect(PDF_AUDIENCES).toEqual(AUDIENCES);
    expect(PDF_LANGUAGES).toEqual(LANGUAGES);
  });

  it('describe every section of the app', () => {
    const described = new Set(pages.flatMap((p) => p.sections));
    const ids = sections.map((s) => s.id).filter((id) => id !== 'dev-ui' && id !== 'guide');
    expect(ids.filter((id) => !described.has(id))).toEqual([]);
    expect([...described].filter((id) => !ids.includes(id))).toEqual([]);
  });
});

describe('examples', () => {
  afterAll(async () => {
    await act(() => i18n.changeLanguage('en'));
  });

  it('are listed with the module that has them', async () => {
    for (const module of EXAMPLE_MODULES) {
      const listed = Object.entries(EXAMPLES).flatMap(([id, m]) => (m === module ? [id] : []));
      expect(Object.keys(await loadExamples(module)).sort(), module).toEqual(listed.sort());
    }
  });

  it.each(LANGUAGES)('render in %s (inside an inert frame, as on the page)', async (lang) => {
    await act(() => i18n.changeLanguage(lang));
    for (const module of EXAMPLE_MODULES) {
      for (const [id, Example] of Object.entries(await loadExamples(module))) {
        const { container, unmount } = render(
          <MemoryRouter>
            <div inert>
              <Example />
            </div>
          </MemoryRouter>,
        );
        expect(container.textContent, id).not.toBe('');
        unmount();
      }
    }
  });
});
