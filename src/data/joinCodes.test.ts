import { describe, expect, it } from 'vitest';
import { formatCode, generateCode, isValidCode, normalizeCode } from './joinCodes';

describe('join codes', () => {
  it('generates valid 10-character codes without look-alike characters', () => {
    for (let i = 0; i < 200; i++) {
      const code = generateCode();
      expect(code).toMatch(/^[2-9a-hjkmnp-z]{10}$/);
      expect(isValidCode(code)).toBe(true);
    }
  });

  it('skips random bytes that would bias the distribution', () => {
    const bytes = [255, 254, 248, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
    expect(generateCode(() => Uint8Array.from(bytes))).toBe('23456789ab');
  });

  it('normalises what students type and formats codes for display', () => {
    expect(normalizeCode(' ABCDE-fghjk ')).toBe('abcdefghjk');
    expect(formatCode('abcdefghjk')).toBe('abcde-fghjk');
    expect(formatCode('mycustomcode')).toBe('mycustomcode');
    expect(isValidCode('short')).toBe(false);
  });
});
