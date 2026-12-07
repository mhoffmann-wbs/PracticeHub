import {
  createUserWithEmailAndPassword,
  EmailAuthProvider,
  GithubAuthProvider,
  linkWithPopup,
  reauthenticateWithCredential,
  reauthenticateWithPopup,
  signInWithPopup,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  unlink,
  updatePassword,
  updateProfile,
} from 'firebase/auth';
import { doc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { AppError, guarded } from './errors';
import { firebase } from './firebase';
import { duringSignUp, refreshSessionUser } from './sessionFirebase';

export const MIN_PASSWORD_LENGTH = 8;

const appUrl = () => `${location.origin}${location.pathname}`;

export interface SignUpInput {
  displayName: string;
  email: string;
  password: string;
  locale: 'en' | 'de';
}

export function signUp({ displayName, email, password, locale }: SignUpInput) {
  return guarded(async () => {
    if (password.length < MIN_PASSWORD_LENGTH) throw new AppError('weakPassword');
    const { auth, db } = firebase();
    const user = await duringSignUp(async () => {
      const { user } = await createUserWithEmailAndPassword(auth, email.trim(), password);
      await updateProfile(user, { displayName: displayName.trim() });
      await setDoc(doc(db, 'users', user.uid), {
        displayName: displayName.trim(),
        email: user.email,
        locale,
        hideFromLeaderboards: false,
        createdAt: serverTimestamp(),
      });
      return user;
    });
    await sendEmailVerification(user, { url: appUrl() }).catch(() => undefined);
  });
}

export const signIn = (email: string, password: string) =>
  guarded(async () => {
    await signInWithEmailAndPassword(firebase().auth, email.trim(), password);
  });

/**
 * Signs in with GitHub (popup). The first time this creates the account; the session then adds
 * the profile with the GitHub name. Refused with `emailAccountExists` when an account with
 * GitHub's email address already signs in with a password: connecting GitHub in the profile
 * links the two.
 */
export const signInWithGitHub = () =>
  guarded(async () => {
    await signInWithPopup(firebase().auth, new GithubAuthProvider());
  });

export const signOut = () => guarded(() => firebaseSignOut(firebase().auth));

export const sendPasswordReset = (email: string) => guarded(() => sendPasswordResetEmail(firebase().auth, email.trim(), { url: appUrl() }));

export const resendVerification = () =>
  guarded(async () => {
    const user = firebase().auth.currentUser;
    if (user) await sendEmailVerification(user, { url: appUrl() });
  });

export const checkVerification = () => guarded(refreshSessionUser);

function currentUser() {
  const user = firebase().auth.currentUser;
  if (!user) throw new AppError('unknown');
  return user;
}

/**
 * Sensitive changes need the password again (Firebase requires a recent sign-in); accounts
 * without a password (`null`) confirm with GitHub instead.
 */
async function reauthenticate(password: string | null) {
  const user = currentUser();
  if (password === null) await reauthenticateWithPopup(user, new GithubAuthProvider());
  else await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email ?? '', password));
  return user;
}

export const changePassword = (currentPassword: string, newPassword: string) =>
  guarded(async () => {
    if (newPassword.length < MIN_PASSWORD_LENGTH) throw new AppError('weakPassword');
    const user = await reauthenticate(currentPassword);
    await updatePassword(user, newPassword);
  });

export interface ProfileChanges {
  displayName?: string;
  locale?: 'en' | 'de';
  hideFromLeaderboards?: boolean;
}

export const updateMyProfile = (changes: ProfileChanges) =>
  guarded(async () => {
    const user = currentUser();
    const name = changes.displayName?.trim();
    await updateDoc(doc(firebase().db, 'users', user.uid), { ...changes, ...(name ? { displayName: name } : {}) });
    if (name) {
      await updateProfile(user, { displayName: name });
      await refreshSessionUser();
    }
  });

/**
 * Links a GitHub account. Instructors are recognised by it (content/instructors.yml); later it
 * also lets them publish content as pull requests.
 */
export const connectGitHub = () =>
  guarded(async () => {
    await linkWithPopup(currentUser(), new GithubAuthProvider());
    await refreshSessionUser();
  });

export const disconnectGitHub = () =>
  guarded(async () => {
    await unlink(currentUser(), GithubAuthProvider.PROVIDER_ID);
    await refreshSessionUser();
  });

/**
 * Asks GitHub (popup) for a token that may write to public repositories, for publishing content
 * as pull requests. Uses the GitHub account linked to this PracticeHub account. The token is
 * returned, never stored in Firestore.
 */
export const requestGitHubToken = (scope: 'public_repo' | 'repo' = 'public_repo') =>
  guarded(async () => {
    const provider = new GithubAuthProvider();
    provider.addScope(scope);
    const result = await reauthenticateWithPopup(currentUser(), provider);
    const token = GithubAuthProvider.credentialFromResult(result)?.accessToken;
    if (!token) throw new AppError('unknown');
    return token;
  });

export { reauthenticate };
