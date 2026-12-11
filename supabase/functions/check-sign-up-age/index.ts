import '@supabase/functions-js/edge-runtime.d.ts';
import { withSupabase } from '@supabase/server';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

const LIMIT = 20;

function clientIp(req: Request): string | null {
  const cloudflare = req.headers.get('cf-connecting-ip')?.trim();
  if (cloudflare) return cloudflare;
  const hops = req.headers.get('x-forwarded-for')?.split(',') ?? [];
  return hops[hops.length - 1]?.trim() || null;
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
    return Response.json({ allowed: data === true });
  }),
};
