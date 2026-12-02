import { describe, expect, it } from 'vitest';
import { precacheFiles, type ChunkInfo } from './vitePluginPwa';

const chunk = (fileName: string, module: string | null, imports: string[] = [], css: string[] = [], isEntry = false): ChunkInfo => ({ fileName, module, imports, css, isEntry });

describe('precacheFiles', () => {
  it('takes the entry, flashcards and Today parts with their imports, and leaves the rest for later', () => {
    const chunks = [
      chunk('index.js', 'index.html', ['shared.js'], ['index.css'], true),
      chunk('shared.js', null),
      chunk('PackPages.js', 'src/sections/flashcards/PackPages.tsx', ['markdown.js'], ['Flashcards.css']),
      chunk('markdown.js', null),
      chunk('quizToday.js', 'src/sections/quizzes/today.ts'),
      chunk('WarmupPage.js', 'src/sections/warmups/WarmupPage.tsx', ['sqljs.js']),
      chunk('sqljs.js', null),
      chunk('liveAv.js', 'src/sections/live/av/LiveAv.tsx'),
    ];
    expect(precacheFiles(chunks)).toEqual(['Flashcards.css', 'PackPages.js', 'index.css', 'index.js', 'markdown.js', 'quizToday.js', 'shared.js']);
  });

  it('copes with import cycles', () => {
    const chunks = [chunk('a.js', 'src/data/a.ts', ['b.js']), chunk('b.js', null, ['a.js'])];
    expect(precacheFiles(chunks)).toEqual(['a.js', 'b.js']);
  });
});
