import { resolve } from 'node:path';
import type { Plugin } from 'vite';
import { buildContent, type BuildResult } from '../src/content/build.ts';
import { formatIssue, hasErrors } from '../src/content/issues.ts';
import { readContentFiles } from './contentFiles.ts';

/**
 * Builds content/ into catalog.json and item JSON and publishes it under <base>content/.
 * Dev server: served from memory, rebuilt and reloaded on every change to content/, errors
 * shown in Vite's overlay. Production build: emitted as assets; any content error fails the build.
 */
export function contentPlugin(): Plugin {
  let contentDir = '';
  let result: BuildResult = { outputs: new Map(), issues: [] };

  const errorText = () => result.issues.filter((i) => i.severity === 'error').map(formatIssue).join('\n');

  return {
    name: 'practicehub-content',

    configResolved(config) {
      // The end-to-end tests build from a frozen copy (CONTENT_DIR=tests/fixtures/content).
      contentDir = resolve(config.root, process.env.CONTENT_DIR ?? 'content');
    },

    configureServer(server) {
      const log = server.config.logger;
      const rebuild = () => {
        result = buildContent(readContentFiles(contentDir));
        for (const issue of result.issues) (issue.severity === 'error' ? log.error : log.warn)(`[content] ${formatIssue(issue)}`);
      };
      const showErrors = () => {
        if (hasErrors(result.issues)) {
          server.ws.send({ type: 'error', err: { message: `Content errors:\n${errorText()}`, stack: '', plugin: 'practicehub-content' } });
        }
      };

      rebuild();
      server.watcher.add(contentDir);
      server.ws.on('connection', showErrors);
      for (const event of ['add', 'change', 'unlink'] as const) {
        server.watcher.on(event, (file) => {
          if (!resolve(file).startsWith(contentDir)) return;
          rebuild();
          if (hasErrors(result.issues)) showErrors();
          else server.ws.send({ type: 'full-reload' });
        });
      }

      server.middlewares.use(`${server.config.base}content/`, (req, res, next) => {
        const path = decodeURIComponent((req.url ?? '').split('?')[0]?.replace(/^\//, '') ?? '');
        const body = result.outputs.get(path);
        if (body === undefined) return next();
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.setHeader('Cache-Control', 'no-store');
        res.end(body);
      });
    },

    buildStart() {
      if (this.meta.watchMode) return;
      result = buildContent(readContentFiles(contentDir));
      for (const issue of result.issues) if (issue.severity === 'warning') this.warn(formatIssue(issue));
      if (hasErrors(result.issues)) this.error(`Content errors:\n${errorText()}`);
    },

    generateBundle() {
      for (const [path, source] of result.outputs) this.emitFile({ type: 'asset', fileName: `content/${path}`, source });
    },
  };
}
