import hljs from 'highlight.js/lib/core';
import bash from 'highlight.js/lib/languages/bash';
import json from 'highlight.js/lib/languages/json';
import python from 'highlight.js/lib/languages/python';
import sql from 'highlight.js/lib/languages/sql';
import yaml from 'highlight.js/lib/languages/yaml';
import createMarkdownIt, { type MarkdownIt } from 'markdown-it';
import { slugify } from '../content/markdown';

hljs.registerLanguage('bash', bash);
hljs.registerLanguage('json', json);
hljs.registerLanguage('python', python);
hljs.registerLanguage('sql', sql);
hljs.registerLanguage('yaml', yaml);

const isExternal = (href: string) => /^https?:\/\//.test(href);

function createRenderer({ document }: { document: boolean }) {
  // Raw HTML is disabled, so content can't inject markup or scripts; markdown-it's link
  // validation also drops javascript: and data: URLs.
  const md = createMarkdownIt({ html: false, linkify: true, typographer: true });

  md.set({
    highlight(code, lang) {
      const html = lang && hljs.getLanguage(lang) ? hljs.highlight(code, { language: lang, ignoreIllegals: true }).value : md.utils.escapeHtml(code);
      return `<pre class="hljs"><code>${html}</code></pre>`;
    },
  });

  // External links open in a new tab, without giving the opened page access to ours.
  const defaultLinkOpen = md.renderer.rules.link_open ?? ((tokens, idx, options, _env, self) => self.renderToken(tokens, idx, options));
  md.renderer.rules.link_open = (tokens, idx, options, env, self) => {
    const token = tokens[idx];
    if (isExternal(String(token?.attrGet('href') ?? ''))) {
      token?.attrSet('target', '_blank');
      token?.attrSet('rel', 'noopener noreferrer');
    }
    return defaultLinkOpen(tokens, idx, options, env, self);
  };

  // Relative image paths (a pack's images/…) are resolved by the caller (env.images).
  const defaultImage = md.renderer.rules.image ?? ((tokens, idx, options, _env, self) => self.renderToken(tokens, idx, options));
  md.renderer.rules.image = (tokens, idx, options, env, self) => {
    const token = tokens[idx];
    const src = String(token?.attrGet('src') ?? '');
    const images = (env as RenderEnv | undefined)?.images;
    if (images && isRelative(src)) {
      const resolved = images(src);
      if (resolved) token?.attrSet('src', resolved);
    }
    token?.attrSet('loading', 'lazy');
    return defaultImage(tokens, idx, options, env, self);
  };

  if (document) {
    md.use(headingIds).use(linkCards);
  }
  return md;
}

/** Turns a relative image path (e.g. "images/vpc.png") into a URL, or undefined to leave it. */
export type ImageResolver = (src: string) => string | undefined;

interface RenderEnv {
  images?: ImageResolver;
}

const isRelative = (src: string) => src !== '' && !/^([a-z][a-z0-9+.-]*:|\/|#)/i.test(src);

export interface TocEntry {
  level: 2 | 3;
  text: string;
  id: string;
}

/** ## and ### headings get ids ("h-<slug>") and are collected into env.toc. */
const headingIds = (md: MarkdownIt) => {
  md.core.ruler.push('heading_ids', (state) => {
    const used = new Map<string, number>();
    const toc: TocEntry[] = [];
    state.tokens.forEach((token, i) => {
      if (token.type !== 'heading_open' || (token.tag !== 'h2' && token.tag !== 'h3')) return;
      const text = (state.tokens[i + 1]?.children ?? [])
        .filter((c) => c.type === 'text' || c.type === 'code_inline')
        .map((c) => c.content)
        .join('')
        .trim();
      const base = slugify(text) || 'section';
      const count = used.get(base) ?? 0;
      used.set(base, count + 1);
      const id = `h-${count ? `${base}-${count}` : base}`;
      token.attrSet('id', id);
      toc.push({ level: token.tag === 'h2' ? 2 : 3, text, id });
    });
    (state.env as { toc?: TocEntry[] }).toc = toc;
  });
};

/**
 * A paragraph that is only an external link, optionally followed by one more line, becomes a
 * link card: the link is the title, the domain is shown, and the next line is the description.
 */
const linkCards = (md: MarkdownIt) => {
  md.core.ruler.push('link_cards', (state) => {
    const tokens = state.tokens;
    for (let i = 0; i + 2 < tokens.length; i++) {
      const [open, inline, close] = [tokens[i], tokens[i + 1], tokens[i + 2]];
      if (open?.type !== 'paragraph_open' || open.hidden || open.level !== 0 || inline?.type !== 'inline' || close?.type !== 'paragraph_close') continue;
      const children = inline.children ?? [];
      const first = children[0];
      const href = String(first?.attrGet('href') ?? '');
      if (first?.type !== 'link_open' || !isExternal(href)) continue;
      const end = children.findIndex((c) => c.type === 'link_close');
      const rest = children.slice(end + 1);
      if (end < 0 || (rest.length > 0 && rest[0]?.type !== 'softbreak')) continue;
      const card = new state.Token('link_card', 'div', 0);
      card.block = true;
      card.meta = { href, title: children.slice(1, end), description: rest.slice(1) };
      tokens.splice(i, 3, card);
    }
  });

  md.renderer.rules.link_card = (tokens, idx, options, env, self) => {
    const { href, title, description } = tokens[idx]?.meta as { href: string; title: []; description: [] };
    const esc = md.utils.escapeHtml;
    const domain = new URL(href).hostname.replace(/^www\./, '');
    const desc = description.length ? `<div class="link-card-description">${self.renderInline(description, options, env)}</div>` : '';
    return (
      `<div class="link-card"><a class="link-card-title" href="${esc(href)}" target="_blank" rel="noopener noreferrer">` +
      `${self.renderInline(title, options, env)}</a><span class="link-card-domain">${esc(domain)}</span>${desc}</div>\n`
    );
  };
};

const inlineRenderer = createRenderer({ document: false });
const documentRenderer = createRenderer({ document: true });

export function renderMarkdown(source: string, images?: ImageResolver): string {
  return inlineRenderer.render(source, { images } satisfies RenderEnv as Record<string, unknown>);
}

/** For whole pages: heading ids with a table of contents, and link cards. */
export function renderMarkdownDocument(source: string): { html: string; toc: TocEntry[] } {
  const env: { toc?: TocEntry[] } = {};
  const html = documentRenderer.render(source, env);
  return { html, toc: env.toc ?? [] };
}
