import { describe, expect, it } from 'vitest';
import { aliasKey, isValidAlias, normalizeAlias } from './guestModel';

describe('guest aliases', () => {
  it('normalises spaces and checks the limits the rules check', () => {
    expect(normalizeAlias('  Night   Owl ')).toBe('Night Owl');
    expect(isValidAlias('Night Owl')).toBe(true);
    expect(isValidAlias('')).toBe(false);
    expect(isValidAlias('x'.repeat(31))).toBe(false);
    expect(isValidAlias(' padded')).toBe(false);
  });

  it('refuses what can’t be a document id', () => {
    expect(isValidAlias('a/b')).toBe(false);
    expect(isValidAlias('.hidden')).toBe(false);
    expect(isValidAlias('__x__')).toBe(false);
  });

  it('indexes aliases in lower case, so they are unique regardless of case', () => {
    expect(aliasKey('Night Owl')).toBe(aliasKey('NIGHT OWL'));
  });
});
