import '@supabase/functions-js/edge-runtime.d.ts';
import { withSupabase } from '@supabase/server';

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
      return Response.json({ error: 'Kontrollera e-post och födelsedatum.' }, { status: 400 });
    }
    const { data, error } = await ctx.supabaseAdmin.rpc('check_sign_up_age', {
      p_email: email,
      p_birth_date: birthDate,
    });
    if (error) return Response.json({ error: 'Kontrollera e-post och födelsedatum.' }, { status: 400 });
    return Response.json({ allowed: data === true });
  }),
};
