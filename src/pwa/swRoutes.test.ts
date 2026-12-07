import { describe, expect, it } from 'vitest';
import { contentKey, keptBuilds, strategyFor } from './swRoutes';

const scope = new URL('https://owner.github.io/PracticeHub/');
const get = (path: string, mode = 'cors') => strategyFor(new URL(path, scope), { method: 'GET', mode }, scope);

describe('strategyFor', () => {
  it('serves built and public files from the caches', () => {
    expect(get('assets/index-abc123.js')).toBe('asset');
    expect(get('icons/icon-192.png')).toBe('asset');
    expect(get('manifest.webmanifest')).toBe('asset');
  });

  it('takes content JSON and pack and quiz images from the network first, but never datasets', () => {
    expect(get('content/catalog.json')).toBe('content');
    expect(get('content/cards/pcep-prep.json?v=42')).toBe('content');
    expect(get('content/quiz/test.key.json?v=42')).toBe('content');
    expect(get('content/cards/pcep-prep/images/loop.png', 'no-cors')).toBe('content');
    expect(get('content/quiz/sql-checkpoint/images/join.svg', 'no-cors')).toBe('content');
    expect(get('content/datasets/museum/museum.json')).toBe('bypass');
    expect(get('content/datasets/museum/museum.sqlite')).toBe('bypass');
  });

  it('falls back to the app for page loads', () => {
    expect(get('./', 'navigate')).toBe('navigate');
    expect(get('index.html', 'navigate')).toBe('navigate');
  });

  it('leaves other sites, other paths and writes alone', () => {
    expect(strategyFor(new URL('https://firestore.googleapis.com/v1/x'), { method: 'GET', mode: 'cors' }, scope)).toBe('bypass');
    expect(strategyFor(new URL('https://cdn.jsdelivr.net/pyodide/x.js'), { method: 'GET', mode: 'cors' }, scope)).toBe('bypass');
    expect(strategyFor(new URL('https://owner.github.io/OtherRepo/assets/a.js'), { method: 'GET', mode: 'cors' }, scope)).toBe('bypass');
    expect(strategyFor(new URL('assets/a.js', scope), { method: 'POST', mode: 'cors' }, scope)).toBe('bypass');
  });
});

describe('contentKey', () => {
  it('keeps one copy per file, whatever the version', () => {
    expect(contentKey(new URL('content/cards/a.json?v=1', scope))).toBe(contentKey(new URL('content/cards/a.json?v=2', scope)));
  });
});

describe('keptBuilds', () => {
  it('keeps the new build and the one before', () => {
    expect(keptBuilds(['a', 'b'], [], 'c')).toEqual(['b', 'c']);
    expect(keptBuilds(['a', 'b'], [], 'b')).toEqual(['a', 'b']);
  });

  it('without a saved list, keeps every build that has a precache', () => {
    expect(keptBuilds(undefined, ['ph-precache-a', 'ph-assets-a', 'ph-content', 'ph-precache-c'], 'c')).toEqual(['a', 'c']);
  });
});
