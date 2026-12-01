import { beforeEach, describe, expect, it } from 'vitest';
import { z } from 'zod';
import { readStored, writeStored } from './storage';

describe('storage', () => {
  beforeEach(() => localStorage.clear());

  it('prefixes keys with "ph."', () => {
    writeStored('theme', 'dark');
    expect(localStorage.getItem('ph.theme')).toBe('"dark"');
  });

  it('round-trips values that match the schema', () => {
    writeStored('n', 3);
    expect(readStored('n', z.number())).toBe(3);
  });

  it('treats invalid or corrupt data as missing', () => {
    writeStored('n', 'three');
    expect(readStored('n', z.number())).toBeUndefined();
    localStorage.setItem('ph.broken', '{not json');
    expect(readStored('broken', z.number())).toBeUndefined();
  });
});
