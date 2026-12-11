import { t } from '@/i18n';
import { showToast } from '@/store/toast';

const GONE_CODES = ['user_not_found', 'session_not_found'];

function isAccountGoneCode(code: unknown): boolean {
  return typeof code === 'string' && GONE_CODES.includes(code);
}

type Hooks = {
  hasSession: () => Promise<boolean>;
  signOutLocal: () => Promise<unknown>;
};

let handling = false;

export async function signOutWhenAccountGone(response: Response, hooks: Hooks): Promise<void> {
  if (response.ok || handling) return;
  const body = await response.json().catch(() => null);
  const code = (body as { error_code?: unknown } | null)?.error_code;
  if (!isAccountGoneCode(code)) return;
  handling = true;
  try {
    if (!(await hooks.hasSession())) return;
    await hooks.signOutLocal();
    showToast({ tone: 'error', message: t('errors.accountGone') });
  } finally {
    handling = false;
  }
}
