import { useEffect, useRef, useState } from 'react';
import { z } from 'zod';
import { readStored, writeStored } from '../../lib/storage';

// Short sound effects for the presenter view (docs/plan/27-game-foundation.md), synthesised with
// Web Audio, so there are no audio files. On by default; the host's choice is kept per browser.

export type SoundKind = 'start' | 'reveal' | 'win' | 'tick' | 'timeUp';

/** Notes per effect: frequency (Hz), start and length (s). */
const NOTES: Record<SoundKind, [number, number, number][]> = {
  start: [
    [523, 0, 0.12],
    [784, 0.12, 0.18],
  ],
  reveal: [
    [659, 0, 0.1],
    [880, 0.1, 0.22],
  ],
  tick: [[988, 0, 0.08]],
  timeUp: [
    [440, 0, 0.18],
    [330, 0.18, 0.35],
  ],
  win: [
    [523, 0, 0.14],
    [659, 0.14, 0.14],
    [784, 0.28, 0.14],
    [1047, 0.42, 0.4],
  ],
};

let ctx: AudioContext | null = null;

export function playSound(kind: SoundKind): void {
  try {
    ctx ??= new AudioContext();
    if (ctx.state === 'suspended') void ctx.resume();
    const now = ctx.currentTime;
    for (const [freq, start, length] of NOTES[kind]) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.0001, now + start);
      gain.gain.exponentialRampToValueAtTime(0.2, now + start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + start + length);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now + start);
      osc.stop(now + start + length + 0.05);
    }
  } catch {
    // No Web Audio: silence.
  }
}

const KEY = 'liveSounds';

/** Whether this browser plays the presenter's sounds, and a setter. */
export function useSoundSetting(): [boolean, (on: boolean) => void] {
  const [on, setOn] = useState(() => readStored(KEY, z.boolean()) ?? true);
  return [
    on,
    (next) => {
      writeStored(KEY, next);
      setOn(next);
    },
  ];
}

/** Plays `kind` whenever `trigger` changes to a new value (not on the first render). */
export function useSoundOn(enabled: boolean, trigger: string, kind: SoundKind | null): void {
  const last = useRef(trigger);
  useEffect(() => {
    if (trigger === last.current) return;
    last.current = trigger;
    if (enabled && kind) playSound(kind);
  }, [enabled, trigger, kind]);
}

/** Seconds before the end of a question when a tick plays; at the end, the time-up sound. */
const TICKS = [5, 4, 3, 2, 1];

/** The last seconds of a question's timer: ticks, then the time-up sound (rescheduled when the time is extended). */
export function useCountdownSounds(enabled: boolean, deadline: number | null): void {
  useEffect(() => {
    if (!enabled || deadline === null) return;
    const ids: number[] = [];
    const at = (secondsLeft: number, kind: SoundKind) => {
      const delay = deadline - secondsLeft * 1000 - Date.now();
      if (delay >= 0) ids.push(window.setTimeout(() => playSound(kind), delay));
    };
    TICKS.forEach((n) => at(n, 'tick'));
    at(0, 'timeUp');
    return () => ids.forEach((id) => window.clearTimeout(id));
  }, [enabled, deadline]);
}
