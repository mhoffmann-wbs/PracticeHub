import { beforeEach, describe, expect, it } from 'vitest';
import { z } from 'zod';
import { mergeNewest, parseEntries, readCache, writeCache } from './detailsCache';

const schema = z.object({ solved: z.boolean(), u: z.number().optional() });

describe('cached progress details', () => {
  beforeEach(() => localStorage.clear());

  it('keeps the newer copy of each entry', () => {
    type Entry = z.infer<typeof schema>;
    const remote: Record<string, Entry> = { a: { solved: true, u: 2 }, b: { solved: false, u: 5 }, c: { solved: true } };
    const local: Record<string, Entry> = { a: { solved: false, u: 1 }, b: { solved: true, u: 6 } };
    expect(mergeNewest(remote, local)).toEqual({ a: { solved: true, u: 2 }, b: { solved: true, u: 6 }, c: { solved: true } });
  });

  it('reads valid entries only, and caches per student and item', () => {
    expect(parseEntries({ a: { solved: true }, b: { solved: 'yes' } }, schema)).toEqual({ a: { solved: true } });
    writeCache('ada', 'warmup:x', schema, 't-1', { solved: true, u: 3 });
    writeCache('ada', 'warmup:x', schema, 't-2', { solved: false, u: 4 });
    expect(readCache('ada', 'warmup:x', schema)).toEqual({ 't-1': { solved: true, u: 3 }, 't-2': { solved: false, u: 4 } });
    expect(readCache('bob', 'warmup:x', schema)).toEqual({});
  });
});
