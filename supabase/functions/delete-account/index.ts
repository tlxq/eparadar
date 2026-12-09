import '@supabase/functions-js/edge-runtime.d.ts';
import { withSupabase } from '@supabase/server';
import { createClient } from '@supabase/supabase-js';

const REMOVE_BATCH = 500;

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
    if (!password) return Response.json({ error: 'Skriv ditt lösenord.' }, { status: 400 });

    const admin = ctx.supabaseAdmin;
    const { data: userData, error: userError } = await admin.auth.admin.getUserById(userId);
    const email = userData?.user?.email;
    if (userError || !email) return Response.json({ error: 'Kontot hittades inte.' }, { status: 400 });

    const { data: allowed, error: gateError } = await admin.rpc('delete_account_attempt', {
      p_user_id: userId,
    });
    if (gateError) return Response.json({ error: 'Kunde inte radera kontot. Testa igen.' }, { status: 500 });
    if (!allowed) {
      return Response.json({
        error: 'För många försök. Vänta en stund och testa igen.',
        code: 'too_many_attempts',
      }, { status: 429 });
    }

    const check = await checkPassword(
      email,
      password,
      typeof captchaToken === 'string' && captchaToken ? captchaToken : undefined,
    );
    if (check === 'captcha') {
      return Response.json({
        error: 'Kunde inte bekräfta att du är en människa. Testa igen.',
        code: 'captcha_failed',
      }, { status: 403 });
    }
    if (check === 'wrong') return Response.json({ error: 'Fel lösenord.' }, { status: 403 });

    await admin.rpc('clear_delete_account_attempts', { p_user_id: userId });

    const { data: files, error: prepareError } = await admin.rpc('prepare_account_deletion', {
      p_user_id: userId,
    });
    if (prepareError) return Response.json({ error: 'Kunde inte radera kontot. Testa igen.' }, { status: 500 });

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
    if (deleteError) return Response.json({ error: 'Kunde inte radera kontot. Testa igen.' }, { status: 500 });

    return Response.json({ deleted: true });
  }),
};
