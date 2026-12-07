import '@supabase/functions-js/edge-runtime.d.ts';
import { withSupabase } from '@supabase/server';

function json(status: number, body: Record<string, unknown>): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

export default {
  fetch: withSupabase({ auth: 'publishable' }, async (req, ctx) => {
    const { email, birthDate } = (await req.json().catch(() => ({}))) as {
      email?: unknown;
      birthDate?: unknown;
    };
    if (
      typeof email !== 'string' ||
      email.length > 254 ||
      !EMAIL.test(email) ||
      typeof birthDate !== 'string' ||
      !DATE.test(birthDate)
    ) {
      return json(400, { error: 'Kontrollera e-post och födelsedatum.' });
    }
    const { data, error } = await ctx.supabaseAdmin.rpc('check_sign_up_age', {
      p_email: email,
      p_birth_date: birthDate,
    });
    if (error) return json(400, { error: 'Kontrollera e-post och födelsedatum.' });
    return json(200, { allowed: data === true });
  }),
};
