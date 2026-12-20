import * as Linking from 'expo-linking';

import { setLocationSharing } from '@/features/map/api';
import { t } from '@/i18n';
import { unregisterPushToken } from '@/lib/push-notifications';
import { supabase } from '@/lib/supabase';

export const RESEND_COOLDOWN_S = 60;
export const CODE_LENGTH = 8;
const CODE_LENGTHS = [6, CODE_LENGTH];
const WRONG_CODE = t('auth.wrongCode');

function authRedirectUrl() {
  return Linking.createURL('/');
}

type SignUpResult = { needsConfirmation: boolean; existingAccount: boolean };

const AGE_CHECK_CODES = [
  'invalid_email',
  'invalid_birth_date',
  'rate_limited',
  'check_failed',
] as const;

type AgeCheckCode = (typeof AGE_CHECK_CODES)[number];

export class AgeCheckError extends Error {
  constructor(readonly reason: AgeCheckCode) {
    super(t(`ageCheck.${reason}`));
  }
}

export async function checkSignUpAge(email: string, birthDate: string): Promise<boolean> {
  const { data, error } = await supabase.functions.invoke('check-sign-up-age', {
    body: { email, birthDate },
  });
  if (error) {
    const body = await (error.context as Response | undefined)?.json?.().catch(() => null);
    const code = (body as { error?: unknown } | null)?.error;
    const known = AGE_CHECK_CODES.find((candidate) => candidate === code);
    if (known) throw new AgeCheckError(known);
    throw error;
  }
  return (data as { allowed?: boolean } | null)?.allowed === true;
}

const DEMO_CODES = ['closed', 'full', 'rate_limited'] as const;
const DEMO_LOGIN_KEY = 'eparadar.demo-login';

type DemoCode = (typeof DEMO_CODES)[number];
export type DemoLogin = { email: string; password: string };

class DemoError extends Error {
  constructor(readonly reason: DemoCode) {
    super(t(`demo.${reason}`));
  }
}

function savedDemoLogin(): DemoLogin | null {
  try {
    const saved = JSON.parse(globalThis.localStorage?.getItem(DEMO_LOGIN_KEY) ?? 'null');
    return typeof saved?.email === 'string' && typeof saved?.password === 'string' ? saved : null;
  } catch {
    return null;
  }
}

export function forgetDemoLogin(): void {
  globalThis.localStorage?.removeItem(DEMO_LOGIN_KEY);
}

export async function reserveDemoAccount(code: string): Promise<DemoLogin> {
  const saved = savedDemoLogin();
  if (saved) return saved;
  const { data, error } = await supabase.functions.invoke('demo-account', { body: { code } });
  if (error) {
    const body = await (error.context as Response | undefined)?.json?.().catch(() => null);
    const reason = (body as { error?: unknown } | null)?.error;
    const known = DEMO_CODES.find((candidate) => candidate === reason);
    if (known) throw new DemoError(known);
    throw error;
  }
  const login = data as DemoLogin;
  globalThis.localStorage?.setItem(DEMO_LOGIN_KEY, JSON.stringify(login));
  return login;
}

export async function signUpWithBirthDate(input: {
  email: string;
  password: string;
  birthDate: string;
}): Promise<SignUpResult> {
  const { data, error } = await supabase.auth.signUp({
    email: input.email,
    password: input.password,
    options: {
      emailRedirectTo: authRedirectUrl(),
      data: { birth_date: input.birthDate },
    },
  });
  if (error) throw error;
  return {
    needsConfirmation: !data.session,
    existingAccount: data.user?.identities?.length === 0,
  };
}

export async function resendConfirmation(email: string): Promise<void> {
  const { error } = await supabase.auth.resend({
    type: 'signup',
    email,
    options: { emailRedirectTo: authRedirectUrl() },
  });
  if (error) throw error;
}

export function isWholeCode(code: string): boolean {
  return CODE_LENGTHS.includes(code.length);
}

export async function verifySignUpCode(email: string, code: string): Promise<void> {
  const { error } = await supabase.auth.verifyOtp({ email, token: code, type: 'email' });
  if (error?.code === 'otp_expired') throw new Error(WRONG_CODE);
  if (error) throw error;
}

const LINK_TYPES = ['email', 'signup'] as const;

export class ConfirmLinkError extends Error {
  constructor(readonly reason: 'dead' | 'failed') {
    super(t(reason === 'dead' ? 'confirmLink.dead' : 'confirmLink.failed'));
  }
}

export async function verifyConfirmLink(tokenHash: string, type: string): Promise<void> {
  const linkType = LINK_TYPES.find((candidate) => candidate === type);
  if (!tokenHash || !linkType) throw new ConfirmLinkError('dead');
  const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type: linkType });
  if (!error) return;
  const status = error.status ?? 0;
  const dead = error.code === 'otp_expired' || (status >= 400 && status < 500 && status !== 429);
  throw new ConfirmLinkError(dead ? 'dead' : 'failed');
}

export async function sendPasswordReset(email: string): Promise<void> {
  const { error } = await supabase.auth.resetPasswordForEmail(email);
  if (error) throw error;
}

export async function resetPasswordWithCode(
  email: string,
  code: string,
  password: string,
): Promise<boolean> {
  const { error } = await supabase.auth.verifyOtp({ email, token: code, type: 'recovery' });
  if (error?.code === 'otp_expired') throw new Error(WRONG_CODE);
  if (error) throw error;
  const { error: saveError } = await supabase.auth.updateUser({ password });
  return !saveError || saveError.code === 'same_password';
}

export class WrongPasswordError extends Error {
  constructor() {
    super(t('account.wrongPassword'));
  }
}

async function checkPassword(email: string, password: string): Promise<void> {
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error?.code === 'invalid_credentials') throw new WrongPasswordError();
  if (error) throw error;
}

export async function changePassword(
  email: string,
  currentPassword: string,
  newPassword: string,
): Promise<void> {
  await checkPassword(email, currentPassword);
  const { error } = await supabase.auth.updateUser({ password: newPassword });
  if (error) throw error;
}

export async function sendEmailChange(
  email: string,
  password: string,
  newEmail: string,
): Promise<void> {
  await checkPassword(email, password);
  const { error } = await supabase.auth.updateUser({ email: newEmail });
  if (error) throw error;
}

export async function resendEmailChange(newEmail: string): Promise<void> {
  const { error } = await supabase.auth.resend({ type: 'email_change', email: newEmail });
  if (error) throw error;
}

export async function verifyEmailChange(newEmail: string, code: string): Promise<void> {
  const { error } = await supabase.auth.verifyOtp({
    email: newEmail,
    token: code,
    type: 'email_change',
  });
  if (error?.code === 'otp_expired') throw new Error(WRONG_CODE);
  if (error) throw error;
}

export function isUnconfirmedEmailError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const { code, message } = err as { code?: unknown; message?: unknown };
  return (
    code === 'email_not_confirmed' ||
    (typeof message === 'string' && /email not confirmed/i.test(message))
  );
}

export function authParams(url: string): Record<string, string> {
  const params: Record<string, string> = {};
  const hashIndex = url.indexOf('#');
  const queryIndex = url.indexOf('?');
  const parts: string[] = [];
  if (queryIndex !== -1 && (hashIndex === -1 || queryIndex < hashIndex)) {
    parts.push(url.slice(queryIndex + 1, hashIndex === -1 ? undefined : hashIndex));
  }
  if (hashIndex !== -1) parts.push(url.slice(hashIndex + 1));
  for (const part of parts) {
    for (const pair of part.split('&')) {
      if (!pair) continue;
      const [rawKey, ...rest] = pair.split('=');
      const decode = (text: string) => decodeURIComponent(text.replace(/\+/g, ' '));
      try {
        params[decode(rawKey)] = decode(rest.join('='));
      } catch {
        continue;
      }
    }
  }
  return params;
}

type AuthLinkResult =
  { kind: 'session'; type: string | null } | { kind: 'error'; code: string | null } | null;

export async function handleAuthLink(url: string): Promise<AuthLinkResult> {
  const params = authParams(url);
  if (params.error_code || params.error) {
    return { kind: 'error', code: params.error_code ?? params.error ?? null };
  }
  if (!params.access_token || !params.refresh_token) return null;
  const { error } = await supabase.auth.setSession({
    access_token: params.access_token,
    refresh_token: params.refresh_token,
  });
  if (error) return { kind: 'error', code: error.code ?? null };
  return { kind: 'session', type: params.type ?? null };
}

export async function signIn(email: string, password: string) {
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;
}

async function turnSharingOffQuietly(): Promise<void> {
  try {
    const { data } = await supabase.auth.getSession();
    const userId = data.session?.user.id;
    if (userId) await setLocationSharing(userId, false);
  } catch {
    return;
  }
}

export async function signOut() {
  await turnSharingOffQuietly();
  await unregisterPushToken();
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}

export async function deleteAccount(password: string): Promise<void> {
  const { error } = await supabase.functions.invoke('delete-account', {
    body: { password },
  });
  if (error) {
    const body = await (error.context as Response | undefined)?.json?.().catch(() => null);
    throw Object.assign(new Error(body?.error ?? t('deleteAccount.failed')), {
      code: body?.code,
    });
  }
  await supabase.auth.signOut({ scope: 'local' });
}
