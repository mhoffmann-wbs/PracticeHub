import { resolve } from 'node:path';
import type { Plugin } from 'vite';
import { buildContent, type BuildResult } from '../src/content/build.ts';
import { extensionOf, IMAGE_TYPES } from '../src/content/cards/images.ts';
import { formatIssue, hasErrors } from '../src/content/issues.ts';
import { readContentFiles } from './contentFiles.ts';
import { buildDatasetAssets } from './datasets.ts';

/**
 * Builds content/ into catalog.json, item JSON and pack images, and datasets into SQLite files, and publishes
 * them under <base>content/. Dev server: served from memory, rebuilt and reloaded on every change
 * to content/, errors shown in Vite's overlay. Production build: emitted as assets; any content
 * error fails the build.
 */
export function contentPlugin(): Plugin {
  let contentDir = '';
  let result: BuildResult = { outputs: new Map(), assets: new Map(), issues: [] };
  let datasets = new Map<string, Uint8Array>();

  const errorText = () => result.issues.filter((i) => i.severity === 'error').map(formatIssue).join('\n');

  return {
    name: 'practicehub-content',

    configResolved(config) {
      // The end-to-end tests build from a frozen copy (CONTENT_DIR=tests/fixtures/content).
      contentDir = resolve(config.root, process.env.CONTENT_DIR ?? 'content');
    },

    configureServer(server) {
      const log = server.config.logger;
      const rebuild = async () => {
        const files = readContentFiles(contentDir);
        result = buildContent(files);
        const assets = await buildDatasetAssets(files);
        datasets = assets.outputs;
        result.issues.push(...assets.issues);
        for (const issue of result.issues) (issue.severity === 'error' ? log.error : log.warn)(`[content] ${formatIssue(issue)}`);
      };
      const showErrors = () => {
        if (hasErrors(result.issues)) {
          server.ws.send({ type: 'error', err: { message: `Content errors:\n${errorText()}`, stack: '', plugin: 'practicehub-content' } });
        }
      };

      const ready = rebuild();
      server.watcher.add(contentDir);
      server.ws.on('connection', showErrors);
      for (const event of ['add', 'change', 'unlink'] as const) {
        server.watcher.on(event, (file) => {
          if (!resolve(file).startsWith(contentDir)) return;
          void rebuild().then(() => {
            if (hasErrors(result.issues)) showErrors();
            else server.ws.send({ type: 'full-reload' });
          });
        });
      }

      server.middlewares.use(`${server.config.base}content/`, (req, res, next) => {
        const path = decodeURIComponent((req.url ?? '').split('?')[0]?.replace(/^\//, '') ?? '');
        void ready.then(() => {
          const data = datasets.get(path);
          if (data) {
            res.setHeader('Content-Type', 'application/gzip');
            res.setHeader('Content-Length', String(data.length));
            res.setHeader('Cache-Control', 'no-store');
            return res.end(Buffer.from(data));
          }
          const asset = result.assets.get(path);
          if (asset) {
            res.setHeader('Content-Type', IMAGE_TYPES[extensionOf(path)] ?? 'application/octet-stream');
            res.setHeader('Content-Length', String(asset.length));
            res.setHeader('Cache-Control', 'no-store');
            return res.end(Buffer.from(asset));
          }
          const body = result.outputs.get(path);
          if (body === undefined) return next();
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.setHeader('Cache-Control', 'no-store');
          res.end(body);
        });
      });
    },

    async buildStart() {
      if (this.meta.watchMode) return;
      const files = readContentFiles(contentDir);
      result = buildContent(files);
      const assets = await buildDatasetAssets(files);
      datasets = assets.outputs;
      result.issues.push(...assets.issues);
      for (const issue of result.issues) if (issue.severity === 'warning') this.warn(formatIssue(issue));
      if (hasErrors(result.issues)) this.error(`Content errors:\n${errorText()}`);
    },

    generateBundle() {
      for (const [path, source] of result.outputs) this.emitFile({ type: 'asset', fileName: `content/${path}`, source });
      for (const [path, source] of result.assets) this.emitFile({ type: 'asset', fileName: `content/${path}`, source });
      for (const [path, source] of datasets) this.emitFile({ type: 'asset', fileName: `content/${path}`, source });
    },
  };
}
