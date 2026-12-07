// Warmup drafts in this browser (ph.drafts, src/publish/useDraft.ts): new warmups under
// `warmup:new:<id>` (opened at /warmups/repo/new?draft=<id>), changes to published ones under
// `warmup:content/warmups/<id>.md`.

export const NEW_DRAFT = 'warmup:new:';
export const EDIT_DRAFT = 'warmup:content/warmups/';

/** Where a draft opens: the new-warmup editor, or the editor of the published warmup with the draft restored. */
export const draftHref = (key: string) =>
  key.startsWith(NEW_DRAFT) ? `/warmups/repo/new?draft=${encodeURIComponent(key.slice(NEW_DRAFT.length))}` : `/warmups/${key.slice(EDIT_DRAFT.length).replace(/\.md$/, '')}/edit?draft`;
