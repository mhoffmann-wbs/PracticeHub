// Ids inside quizzes. Option ids come from the option text, so reordering options keeps them;
// question ids are random and written into the file once (`npm run content:ids`, the editor).

/** FNV-1a hash of the normalised text, as 6 base-36 characters. */
export function optionId(text: string): string {
  const normalised = text.trim().replace(/\s+/g, ' ').toLowerCase();
  let h = 0x811c9dc5;
  for (let i = 0; i < normalised.length; i++) {
    h ^= normalised.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return `o-${(h >>> 0).toString(36).padStart(6, '0').slice(-6)}`;
}

/** A question id like "q-4k2x" not in `taken`. */
export function newQuestionId(taken: ReadonlySet<string>, random: () => number = Math.random): string {
  for (;;) {
    const id = `q-${Math.floor(random() * 36 ** 4)
      .toString(36)
      .padStart(4, '0')}`;
    if (!taken.has(id)) return id;
  }
}
