import { auth } from '../../lib/api';

export async function signIn(email: string, password: string) {
  return auth.signInWithPassword({ email, password });
}

export async function signUp(email: string, password: string, displayName?: string) {
  return auth.signUp({ email, password, displayName });
}

export async function signOut() {
  return auth.signOut();
}

export function resendConfirmation(email: string) {
  return auth.resend({ type: 'signup', email: email.trim() });
}

export function requestPasswordReset(email: string) {
  return auth.resetPasswordForEmail(email.trim());
}
