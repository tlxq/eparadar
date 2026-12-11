import '@supabase/functions-js/edge-runtime.d.ts';
import { withSupabase } from '@supabase/server';
import type { SupabaseClient } from '@supabase/supabase-js';

import { existingAccountMail } from '../_shared/existing-account-mail.ts';
import { sendMail } from '../_shared/resend.ts';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

const LIMIT = 20;
const SENDER = 'epaRadar <contact@eparadar.se>';

function clientIp(req: Request): string | null {
  const cloudflare = req.headers.get('cf-connecting-ip')?.trim();
  if (cloudflare) return cloudflare;
  const hops = req.headers.get('x-forwarded-for')?.split(',') ?? [];
  return hops[hops.length - 1]?.trim() || null;
}

async function mailIfKnown(admin: SupabaseClient, email: string): Promise<void> {
  const resendKey = Deno.env.get('RESEND_API_KEY');
  if (!resendKey) return;
  const { data: claimed, error } = await admin.rpc('claim_existing_account_mail', { p_email: email });
  if (error) {
    console.error('existing account check failed', error.message);
    return;
  }
  if (claimed === true) await sendMail(resendKey, { from: SENDER, to: email, ...existingAccountMail() });
}

export default {
  fetch: withSupabase({ auth: 'publishable' }, async (req, ctx) => {
    const { data: limited, error: limitError } = await ctx.supabaseAdmin.rpc('hit_rate_limit', {
      p_scope: 'age-check',
      p_ip: clientIp(req),
      p_max: LIMIT,
    });
    if (limitError) {
      console.error('age check rate limit failed', limitError.message);
      return Response.json({ error: 'check_failed' }, { status: 502 });
    }
    if (limited === true)
      return Response.json({ error: 'rate_limited' }, { status: 429 });

    const { email, birthDate } = (await req.json().catch(() => ({}))) as {
      email?: unknown;
      birthDate?: unknown;
    };
    if (typeof email !== 'string' || email.length > 254 || !EMAIL.test(email)) {
      return Response.json({ error: 'invalid_email' }, { status: 400 });
    }
    if (typeof birthDate !== 'string' || !DATE.test(birthDate)) {
      return Response.json({ error: 'invalid_birth_date' }, { status: 400 });
    }
    const { data, error } = await ctx.supabaseAdmin.rpc('check_sign_up_age', {
      p_email: email,
      p_birth_date: birthDate,
    });
    if (error) {
      const code = /e-post/i.test(error.message) ? 'invalid_email' : 'invalid_birth_date';
      return Response.json({ error: code }, { status: 400 });
    }
    if (data === true) EdgeRuntime.waitUntil(mailIfKnown(ctx.supabaseAdmin, email.trim()));
    return Response.json({ allowed: data === true });
  }),
};
