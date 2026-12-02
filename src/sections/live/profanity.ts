// Words kept off the projector in word clouds and text walls (folded like word-cloud entries).
// Deliberately short: it catches the obvious.
const BLOCKED = new Set([
  'arse', 'arsehole', 'ass', 'asshole', 'bastard', 'bitch', 'bollock', 'bullshit', 'cock', 'crap', 'cunt', 'damn', 'dick', 'dickhead', 'fuck', 'fucker', 'fucking',
  'motherfucker', 'nigger', 'piss', 'prick', 'pussy', 'shit', 'slut', 'twat', 'wanker', 'whore',
  'arsch', 'arschloch', 'fick', 'ficken', 'fotze', 'hure', 'kacke', 'miststück', 'muschi', 'nutte', 'scheiße', 'scheisse', 'schlampe', 'schwanz', 'schwuchtel', 'spast', 'wichser',
]);

/** Whether an entry contains a blocked word (also as a plural). */
export function isBlocked(entry: string): boolean {
  return entry
    .toLowerCase()
    .split(/[^\p{L}]+/u)
    .some((w) => BLOCKED.has(w) || BLOCKED.has(w.replace(/e?s$/, '')));
}
