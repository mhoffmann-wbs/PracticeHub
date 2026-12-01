// Markdown helpers shared by all content parsers. Node-safe: no DOM or Vite APIs.
// Line numbers are 1-based and refer to the whole file, so issues can point at the source.

export interface FrontMatterSplit {
  /** The YAML between the --- lines, or null when the file has no front matter. */
  data: string | null;
  dataStartLine: number;
  body: string;
  bodyStartLine: number;
}

export function splitFrontMatter(source: string): FrontMatterSplit {
  const lines = source.split('\n');
  if (lines[0]?.trim() !== '---') return { data: null, dataStartLine: 0, body: source, bodyStartLine: 1 };
  const end = lines.findIndex((line, i) => i > 0 && line.trim() === '---');
  if (end === -1) return { data: null, dataStartLine: 0, body: source, bodyStartLine: 1 };
  return {
    data: lines.slice(1, end).join('\n'),
    dataStartLine: 2,
    body: lines.slice(end + 1).join('\n'),
    bodyStartLine: end + 2,
  };
}

export interface HeadingAttrs {
  /** Heading text without the attribute block. */
  text: string;
  id?: string;
  classes: string[];
  attrs: Record<string, string>;
}

/** Reads a trailing `{#id .class key=value key="quoted value"}` block from a heading. */
export function parseHeadingAttrs(heading: string): HeadingAttrs {
  const match = /\s*\{([^{}]*)\}\s*$/.exec(heading);
  const result: HeadingAttrs = { text: heading.trim(), classes: [], attrs: {} };
  if (!match) return result;
  result.text = heading.slice(0, match.index).trim();
  for (const [, token] of (match[1] ?? '').matchAll(/(\S+?=(?:"[^"]*"|\S+)|\S+)/g)) {
    if (!token) continue;
    if (token.startsWith('#')) result.id = token.slice(1);
    else if (token.startsWith('.')) result.classes.push(token.slice(1));
    else {
      const eq = token.indexOf('=');
      if (eq > 0) result.attrs[token.slice(0, eq)] = token.slice(eq + 1).replace(/^"(.*)"$/, '$1');
    }
  }
  return result;
}

const FENCE = /^ {0,3}(`{3,}|~{3,})(.*)$/;

export type LineKind = 'text' | 'fence-open' | 'code' | 'fence-close';

/** Walks the lines of `text`, telling apart normal text, code fence lines and code inside fences. */
export function eachLine(text: string, visit: (line: string, index: number, kind: LineKind, info: string) => void) {
  let open: string | null = null;
  text.split('\n').forEach((line, index) => {
    const fence = FENCE.exec(line);
    if (open === null) {
      if (fence) {
        open = fence[1] ?? '```';
        visit(line, index, 'fence-open', (fence[2] ?? '').trim());
      } else visit(line, index, 'text', '');
    } else if (fence && fence[1]?.[0] === open[0] && (fence[1]?.length ?? 0) >= open.length && !fence[2]?.trim()) {
      open = null;
      visit(line, index, 'fence-close', '');
    } else visit(line, index, 'code', '');
  });
}

export interface MarkdownSection extends HeadingAttrs {
  level: number;
  /** Line of the heading. */
  line: number;
  body: string;
  bodyStartLine: number;
}

/**
 * Splits a body at headings of exactly `level` (## by default), ignoring headings inside
 * code fences. Text before the first heading is the intro.
 */
export function splitSections(body: string, startLine = 1, level = 2): { intro: string; sections: MarkdownSection[] } {
  const marker = new RegExp(`^#{${level}}\\s+(.*)$|^#{${level}}$`);
  const lines = body.split('\n');
  const starts: { index: number; heading: string }[] = [];
  eachLine(body, (line, index, kind) => {
    const m = kind === 'text' && marker.exec(line);
    if (m) starts.push({ index, heading: m[1] ?? '' });
  });
  const sections = starts.map(({ index, heading }, i) => {
    const end = starts[i + 1]?.index ?? lines.length;
    return {
      ...parseHeadingAttrs(heading),
      level,
      line: startLine + index,
      body: lines.slice(index + 1, end).join('\n'),
      bodyStartLine: startLine + index + 1,
    };
  });
  return { intro: lines.slice(0, starts[0]?.index ?? lines.length).join('\n'), sections };
}

export interface TaskItem {
  checked: boolean;
  text: string;
  line: number;
}

/** `- [x] text` and `- [ ] text` items (also with * or +), outside code fences. */
export function parseTaskList(text: string, startLine = 1): TaskItem[] {
  const items: TaskItem[] = [];
  eachLine(text, (line, index, kind) => {
    const m = kind === 'text' && /^\s*[-*+]\s+\[([ xX])\]\s+(.*)$/.exec(line);
    if (m) items.push({ checked: m[1] !== ' ', text: (m[2] ?? '').trim(), line: startLine + index });
  });
  return items;
}

export interface CodeFence {
  lang: string;
  code: string;
  line: number;
}

export function extractFences(text: string, startLine = 1): CodeFence[] {
  const fences: CodeFence[] = [];
  let current: { lang: string; lines: string[]; line: number } | null = null;
  eachLine(text, (line, index, kind, info) => {
    if (kind === 'fence-open') current = { lang: info.split(/\s+/)[0] ?? '', lines: [], line: startLine + index };
    else if (kind === 'code') current?.lines.push(line);
    else if (kind === 'fence-close' && current) {
      fences.push({ lang: current.lang, code: current.lines.join('\n'), line: current.line });
      current = null;
    }
  });
  return fences;
}

/** Rough plain text for search excerpts: markup removed, code kept. */
export function plainText(markdown: string): string {
  return markdown
    .replace(/^ {0,3}(`{3,}|~{3,}).*$/gm, '')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/^\s{0,3}(#{1,6}|>|[-*+]|\d+\.)\s+/gm, '')
    .replace(/[*_`|]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/** ASCII slug, valid as a content id: lowercase letters and digits, everything else becomes dashes. */
export function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/ß/g, 'ss')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}
