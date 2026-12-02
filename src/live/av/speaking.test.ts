import { describe, expect, it } from 'vitest';
import { levelOf, nextSpeaking, SPEAKING_HOLD_MS, SPEAKING_LEVEL } from './speaking';

describe('speaking', () => {
  it('measures the level of a waveform', () => {
    expect(levelOf(new Uint8Array(64).fill(128))).toBe(0);
    expect(levelOf(Uint8Array.from({ length: 64 }, (_, i) => (i % 2 ? 192 : 64)))).toBeCloseTo(0.5);
  });

  it('turns on when loud and holds through short pauses', () => {
    let s = { speaking: false, loudAt: 0 };
    s = nextSpeaking(s, SPEAKING_LEVEL / 2, 100);
    expect(s.speaking).toBe(false);
    s = nextSpeaking(s, SPEAKING_LEVEL * 3, 200);
    expect(s).toEqual({ speaking: true, loudAt: 200 });
    s = nextSpeaking(s, 0, 200 + SPEAKING_HOLD_MS - 1);
    expect(s.speaking).toBe(true);
    s = nextSpeaking(s, 0, 200 + SPEAKING_HOLD_MS);
    expect(s.speaking).toBe(false);
  });
});
