// Builds the service worker (src/pwa/sw.ts → sw.js at the site root) and writes into it this
// build's id and the files to precache: index.html, the public files (manifest, icons) and the
// JavaScript and CSS that the shell, Today, flashcards and the data layer need, found from the
// module graph. Everything else is cached when first used (docs/plan/16-pwa.md).
import { createHash } from 'node:crypto';
import { readdirSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import type { Plugin, ResolvedConfig, Rolldown } from 'vite';

const SW_SOURCE = 'src/pwa/sw.ts';
const SW_FILE = 'sw.js';

/** Source modules whose chunks are precached (with everything they import statically): what offline flashcards need. */
export const PRECACHE_MODULES = [
  /^src\/app\//,
  /^src\/catalog\//,
  /^src\/data\//,
  /^src\/ui\//,
  /^src\/sections\/(flashcards|home|account)\//,
  /^src\/sections\/[^/]+\/today\.tsx?$/,
];

export interface ChunkInfo {
  fileName: string;
  /** The chunk's own module, relative to the project root (null for shared chunks). */
  module: string | null;
  isEntry: boolean;
  imports: string[];
  css: string[];
}

/** The entry chunk and the chunks of matching modules, with their static imports and CSS. */
export function precacheFiles(chunks: readonly ChunkInfo[], modules: readonly RegExp[] = PRECACHE_MODULES): string[] {
  const byName = new Map(chunks.map((c) => [c.fileName, c]));
  const files = new Set<string>();
  const add = (chunk: ChunkInfo | undefined) => {
    if (!chunk || files.has(chunk.fileName)) return;
    files.add(chunk.fileName);
    chunk.css.forEach((css) => files.add(css));
    chunk.imports.forEach((name) => add(byName.get(name)));
  };
  for (const chunk of chunks) if (chunk.isEntry || (chunk.module && modules.some((m) => m.test(chunk.module!)))) add(chunk);
  return [...files].sort();
}

/** Public files except the guide's PDFs (public/guide/, scripts/guidePdf.ts): too big to keep for offline use. */
function publicFiles(dir: string, base = dir): string[] {
  return readdirSync(dir, { withFileTypes: true })
    .flatMap((e) => (e.isDirectory() ? publicFiles(join(dir, e.name), base) : [relative(base, join(dir, e.name)).replaceAll('\\', '/')]))
    .filter((file) => !file.endsWith('.pdf'));
}

export function pwaPlugin(): Plugin {
  let config: ResolvedConfig;
  return {
    name: 'practicehub-pwa',
    apply: 'build',
    enforce: 'post',
    configResolved(resolved) {
      config = resolved;
    },
    buildStart() {
      this.emitFile({ type: 'chunk', id: resolve(config.root, SW_SOURCE), fileName: SW_FILE });
    },
    generateBundle(_options, bundle: Rolldown.OutputBundle) {
      const sw = bundle[SW_FILE] as Rolldown.OutputChunk | undefined;
      if (!sw) this.error(`${SW_FILE} was not built`);
      // A classic service worker script can't import: sw.ts may only use modules nothing else uses.
      if (sw.imports.length > 0 || sw.dynamicImports.length > 0) this.error(`${SW_FILE} imports ${[...sw.imports, ...sw.dynamicImports].join(', ')}; keep its modules out of the app`);
      const chunks = Object.values(bundle).flatMap((out): ChunkInfo[] =>
        out.type === 'chunk' && out.fileName !== SW_FILE
          ? [
              {
                fileName: out.fileName,
                module: out.facadeModuleId ? relative(config.root, out.facadeModuleId).replaceAll('\\', '/') : null,
                isEntry: out.isEntry,
                imports: out.imports,
                css: [...(out.viteMetadata?.importedCss ?? [])],
              },
            ]
          : [],
      );
      const files = ['index.html', ...(config.publicDir ? publicFiles(config.publicDir) : []), ...precacheFiles(chunks)];
      const html = bundle['index.html'];
      const build = createHash('sha256')
        .update(files.join('\n'))
        .update(html?.type === 'asset' ? String(html.source) : '')
        .digest('hex')
        .slice(0, 12);
      if (!sw.code.includes('__PRECACHE__')) this.error(`${SW_FILE} lost its __PRECACHE__ placeholder`);
      sw.code = sw.code.replaceAll('__PRECACHE__', JSON.stringify({ build, files }));
    },
  };
}
