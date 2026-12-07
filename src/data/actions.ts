import type { ProfileChanges } from './auth';

// Account actions the app shell needs (menu, banner, language switch). They load the Firebase
// code on demand, so the shell itself stays small. Lazily loaded pages import auth.ts directly.

export const signOut = async () => (await import('./auth')).signOut();
export const updateMyProfile = async (changes: ProfileChanges) => (await import('./auth')).updateMyProfile(changes);
export const resendVerification = async () => (await import('./auth')).resendVerification();
/** Guests (step 17): leave the batch and delete what is stored about them. */
export const leaveAsGuest = async () => (await import('./guests')).leaveAsGuest();
/** Visitors of a public live session (step 39): leave it and delete what they answered. */
export const leaveAsVisitor = async () => (await import('./visitors')).leaveAsVisitor();
export const checkVerification = async () => (await import('./auth')).checkVerification();
