// Guest aliases (step 17): the name a guest is known by in their batch. The rules check the same
// limits, and index the alias in lower case so it is unique among the batch's guests.
export const MAX_ALIAS_LENGTH = 30;

/** Trims and collapses spaces. */
export const normalizeAlias = (input: string) => input.trim().replace(/\s+/g, ' ');

/** Document ids can't contain "/", start with "." or be "__…__"; the rules refuse the same. */
export const isValidAlias = (alias: string) => alias.length >= 1 && alias.length <= MAX_ALIAS_LENGTH && alias === alias.trim() && !alias.includes('/') && !alias.startsWith('.') && !alias.startsWith('__');

/** The id of batches/{b}/aliases/{id}. */
export const aliasKey = (alias: string) => alias.toLowerCase();
