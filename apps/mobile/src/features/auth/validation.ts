import { t } from '@/i18n';

export const MIN_PASSWORD_LENGTH = 8;
const USERNAME_MIN = 3;
export const USERNAME_MAX = 20;
const DISPLAY_NAME_MAX = 40;

export function displayNameError(input: string): string | null {
  const value = input.trim();
  if (!value) return t('validation.nameMissing');
  if (value.length > DISPLAY_NAME_MAX) return t('validation.tooLong', { max: DISPLAY_NAME_MAX });
  return null;
}

export function normalizeUsername(input: string): string {
  return input.trim().replace(/^@/, '').toLowerCase();
}

export function usernameError(input: string): string | null {
  const value = normalizeUsername(input);
  if (!value) return t('validation.usernameMissing');
  if (value.length < USERNAME_MIN) return t('validation.tooShort', { min: USERNAME_MIN });
  if (value.length > USERNAME_MAX) return t('validation.tooLong', { max: USERNAME_MAX });
  if (!/^[a-z0-9._]+$/.test(value)) {
    return t('validation.usernameChars');
  }
  return null;
}

export function emailError(input: string): string | null {
  const value = input.trim();
  if (!value) return t('validation.emailMissing');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value)) {
    return t('validation.emailInvalid');
  }
  return null;
}

export function passwordError(input: string): string | null {
  if (!input) return t('validation.passwordMissing');
  if (input.length < MIN_PASSWORD_LENGTH) {
    return t('validation.passwordShort', { min: MIN_PASSWORD_LENGTH, length: input.length });
  }
  if (input.trim() !== input) return t('validation.passwordSpaces');
  return null;
}
