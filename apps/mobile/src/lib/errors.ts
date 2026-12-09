import { t } from '@/i18n';

export const fallbackError = t('errors.fallback');
export const networkError = t('errors.network');

const loggedOut = t('errors.auth.session_not_found');
const accountExists = t('errors.auth.user_already_exists');

const authCodes: Record<string, string> = {
  ...t('errors.auth', { returnObjects: true }),
  email_exists: accountExists,
  captcha_failed: t('captcha.failed'),
  session_expired: loggedOut,
  refresh_token_not_found: loggedOut,
};

const englishMessages: [RegExp, string][] = [
  [/invalid login credentials/i, authCodes.invalid_credentials],
  [/email not confirmed/i, authCodes.email_not_confirmed],
  [/user already registered/i, authCodes.user_already_exists],
  [/password should be at least/i, authCodes.weak_password],
  [/unable to validate email|invalid format/i, authCodes.email_address_invalid],
  [/rate limit|too many requests/i, authCodes.over_request_rate_limit],
  [/not authenticated|jwt expired|invalid jwt|auth session missing/i, authCodes.session_not_found],
  [/network request failed|failed to fetch|network error|load failed|fetch failed/i, networkError],
  [/exceeded the maximum allowed size|payload too large/i, t('errors.fileTooLarge')],
  [/mime type .* is not supported|invalid mime/i, t('errors.fileType')],
  [/row-level security|permission denied/i, t('errors.notAllowed')],
  [/duplicate key value/i, t('errors.duplicate')],
  [/violates check constraint|value too long/i, t('errors.invalidField')],
  [/a conversation needs at least 2 members/i, t('errors.chatMembers')],
  [/edge function returned a non-2xx/i, fallbackError],
];

function hasEnglishShape(message: string) {
  return (
    /^[\x20-\x7e]+$/.test(message) &&
    !/[åäöÅÄÖ]/.test(message) &&
    /\b(the|is|not|of|to|failed|invalid|error|could|cannot|unable)\b/i.test(message)
  );
}

export function getErrorMessage(err: unknown): string {
  if (!err || typeof err !== 'object') return fallbackError;
  const { message, code } = err as { message?: unknown; code?: unknown };
  if (typeof code === 'string' && authCodes[code]) return authCodes[code];
  if (typeof message !== 'string' || !message.trim()) return fallbackError;
  for (const [pattern, text] of englishMessages) {
    if (pattern.test(message)) return text;
  }
  if (typeof code === 'string' && code !== 'P0001') return fallbackError;
  if (hasEnglishShape(message)) return fallbackError;
  return message;
}
