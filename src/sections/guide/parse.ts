// A tutorial page: Markdown with a "# Title" first and "::example <id>" lines for rendered examples.

export type GuideBlock = { kind: 'markdown'; source: string } | { kind: 'example'; id: string };

const EXAMPLE = /^::example ([a-z0-9-]+)\s*$/;

export function parseGuidePage(text: string): { title: string; blocks: GuideBlock[] } {
  const lines = text.replace(/\r\n/g, '\n').split('\n');
  const first = lines.findIndex((l) => l.trim() !== '');
  const title = /^# (.+)$/.exec(lines[first] ?? '')?.[1]?.trim() ?? '';
  const blocks: GuideBlock[] = [];
  let markdown: string[] = [];
  const flush = () => {
    const source = markdown.join('\n').trim();
    if (source) blocks.push({ kind: 'markdown', source });
    markdown = [];
  };
  let fence = false;
  for (const line of lines.slice(title ? first + 1 : 0)) {
    if (/^(```|~~~)/.test(line)) fence = !fence;
    const example = fence ? null : EXAMPLE.exec(line);
    if (example) {
      flush();
      blocks.push({ kind: 'example', id: example[1]! });
    } else markdown.push(line);
  }
  flush();
  return { title, blocks };
}

/** Links to other tutorial pages in a page's text: [audience, page id]. */
export function guideLinks(text: string): [string, string][] {
  return [...text.matchAll(/\]\(#\/guide\/([a-z-]+)\/([a-z0-9-]+)(?:#[^)]*)?\)/g)].map((m) => [m[1]!, m[2]!]);
}
