import { describe, expect, it } from 'vitest';
import { isBlocked } from './profanity';

describe('isBlocked', () => {
  it('catches blocked words in any case, as plurals and inside phrases', () => {
    expect(['Shit', 'bitches', 'what the fuck', 'Scheiße'].map(isBlocked)).toEqual([true, true, true, true]);
    expect(['clustering', 'assignment', 'Klasse', 'passes', 'classes'].map(isBlocked)).toEqual([false, false, false, false, false]);
  });
});
