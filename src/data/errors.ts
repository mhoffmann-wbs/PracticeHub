/** Known failures, as i18n keys under "errors.". */
export type ErrorKey =
  | 'wrongCredentials'
  | 'emailInUse'
  | 'weakPassword'
  | 'invalidEmail'
  | 'tooManyRequests'
  | 'offline'
  | 'recentLoginNeeded'
  | 'permissionDenied'
  | 'invalidCode'
  | 'expiredCode'
  | 'alreadyMember'
  | 'githubInUse'
  | 'emailAccountExists'
  | 'githubNotEnabled'
  | 'popupBlocked'
  | 'cancelled'
  | 'reportLimit'
  | 'guestsNotAllowed'
  | 'guestsNotEnabled'
  | 'aliasTaken'
  | 'notPublic'
  | 'invalidAlias'
  | 'unknown';

/** An error the UI can explain; thrown by the functions in src/data/. */
export class AppError extends Error {
  readonly key: ErrorKey;
  constructor(key: ErrorKey, cause?: unknown) {
    super(key, { cause });
    this.key = key;
  }
}

const FIREBASE_CODES: Record<string, ErrorKey> = {
  'auth/invalid-credential': 'wrongCredentials',
  'auth/wrong-password': 'wrongCredentials',
  'auth/user-not-found': 'wrongCredentials',
  'auth/email-already-in-use': 'emailInUse',
  'auth/weak-password': 'weakPassword',
  'auth/password-does-not-meet-requirements': 'weakPassword',
  'auth/invalid-email': 'invalidEmail',
  'auth/missing-email': 'invalidEmail',
  'auth/too-many-requests': 'tooManyRequests',
  'auth/network-request-failed': 'offline',
  'auth/requires-recent-login': 'recentLoginNeeded',
  'permission-denied': 'permissionDenied',
  'auth/credential-already-in-use': 'githubInUse',
  'auth/provider-already-linked': 'githubInUse',
  'auth/account-exists-with-different-credential': 'emailAccountExists',
  'auth/operation-not-allowed': 'githubNotEnabled',
  'auth/popup-blocked': 'popupBlocked',
  'auth/popup-closed-by-user': 'cancelled',
  'auth/cancelled-popup-request': 'cancelled',
  unavailable: 'offline',
};

export function toAppError(err: unknown): AppError {
  if (err instanceof AppError) return err;
  // Firebase errors carry a string code; checked by shape so this module doesn't load the SDK.
  const code = (err as { code?: unknown } | null)?.code;
  return new AppError((typeof code === 'string' && FIREBASE_CODES[code]) || 'unknown', err);
}

/** Runs `fn`, turning any failure into an AppError. */
export async function guarded<T>(fn: () => Promise<T>): Promise<T> {
  try {
    return await fn();
  } catch (err) {
    throw toAppError(err);
  }
}
