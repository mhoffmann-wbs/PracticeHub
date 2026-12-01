// Batch passwords: 10 characters from an alphabet without look-alikes (no 0/o, 1/l/i),
// shown as "abcde-fghjk". About 8·10^14 possibilities, so they can't be guessed.
const ALPHABET = '23456789abcdefghjkmnpqrstuvwxyz';
export const CODE_LENGTH = 10;
export const MIN_CODE_LENGTH = 8;

export function generateCode(random: (n: number) => Uint8Array = (n) => crypto.getRandomValues(new Uint8Array(n))): string {
  // Rejection sampling keeps every character equally likely.
  const limit = 256 - (256 % ALPHABET.length);
  let code = '';
  while (code.length < CODE_LENGTH) {
    for (const byte of random(CODE_LENGTH * 2)) {
      if (byte < limit && code.length < CODE_LENGTH) code += ALPHABET[byte % ALPHABET.length];
    }
  }
  return code;
}

/** What students may type (any case, spaces, dashes) to the document id ("abcde12345"). */
export function normalizeCode(input: string): string {
  return input.toLowerCase().replace(/[^a-z0-9]/g, '');
}

export function formatCode(code: string): string {
  return code.length === CODE_LENGTH ? `${code.slice(0, 5)}-${code.slice(5)}` : code;
}

export const isValidCode = (code: string) => /^[a-z0-9]{8,40}$/.test(code);
