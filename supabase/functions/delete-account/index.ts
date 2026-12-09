import '@supabase/functions-js/edge-runtime.d.ts';
import { withSupabase } from '@supabase/server';
import { createClient } from '@supabase/supabase-js';

const REMOVE_BATCH = 500;

function json(status: number, body: Record<string, unknown>): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

type PasswordCheck = 'ok' | 'wrong' | 'captcha';

async function checkPassword(
  email: string,
  password: string,
  captchaToken: string | undefined,
): Promise<PasswordCheck> {
  const client = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { error } = await client.auth.signInWithPassword({
    email,
    password,
    options: { captchaToken },
  });
  if (!error) return 'ok';
  return error.code === 'captcha_failed' ? 'captcha' : 'wrong';
}

export default {
  fetch: withSupabase({ auth: 'user' }, async (req, ctx) => {
    const userId = ctx.userClaims!.id;
    const { password, captchaToken } = (await req.json().catch(() => ({}))) as {
      password?: string;
      captchaToken?: string;
    };
    if (!password) return json(400, { error: 'Skriv ditt lösenord.' });

    const admin = ctx.supabaseAdmin;
    const { data: userData, error: userError } = await admin.auth.admin.getUserById(userId);
    const email = userData?.user?.email;
    if (userError || !email) return json(400, { error: 'Kontot hittades inte.' });

    const { data: allowed, error: gateError } = await admin.rpc('delete_account_attempt', {
      p_user_id: userId,
    });
    if (gateError) return json(500, { error: 'Kontot kunde inte raderas. Försök igen.' });
    if (!allowed) {
      return json(429, {
        error: 'För många försök. Vänta en stund och försök igen.',
        code: 'too_many_attempts',
      });
    }

    const check = await checkPassword(
      email,
      password,
      typeof captchaToken === 'string' && captchaToken ? captchaToken : undefined,
    );
    if (check === 'captcha') {
      return json(403, {
        error: 'Kunde inte bekräfta att du är en människa. Försök igen.',
        code: 'captcha_failed',
      });
    }
    if (check === 'wrong') return json(403, { error: 'Fel lösenord.' });

    await admin.rpc('clear_delete_account_attempts', { p_user_id: userId });

    const { data: files, error: prepareError } = await admin.rpc('prepare_account_deletion', {
      p_user_id: userId,
    });
    if (prepareError) return json(500, { error: 'Kontot kunde inte raderas. Försök igen.' });

    const byBucket = new Map<string, string[]>();
    for (const file of (files ?? []) as { bucket: string; path: string }[]) {
      byBucket.set(file.bucket, [...(byBucket.get(file.bucket) ?? []), file.path]);
    }
    for (const [bucket, paths] of byBucket) {
      for (let i = 0; i < paths.length; i += REMOVE_BATCH) {
        await admin.storage.from(bucket).remove(paths.slice(i, i + REMOVE_BATCH));
      }
    }

    const { error: deleteError } = await admin.auth.admin.deleteUser(userId);
    if (deleteError) return json(500, { error: 'Kontot kunde inte raderas. Försök igen.' });

    return json(200, { deleted: true });
  }),
};
