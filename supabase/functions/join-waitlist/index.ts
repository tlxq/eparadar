import '@supabase/functions-js/edge-runtime.d.ts';
import { withSupabase } from '@supabase/server';

import { CONTACT_EMAIL } from '../../../packages/legal/src/types.ts';
import { Colors } from '../../../packages/theme/src/colors.ts';

const FAIL = 'Något gick fel. Försök igen om en liten stund.';

const CONFIRMATION_HTML = `
<div style="font-family: -apple-system, sans-serif; max-width: 480px; margin: 0 auto; color: ${Colors.light.text};">
  <p style="font-size:13px; color:${Colors.light.textSecondary}; letter-spacing:0.06em; text-transform:uppercase; margin:0 0 12px;">epaRadar</p>
  <h1 style="font-size:22px; margin:0 0 16px;">Du är med på listan.</h1>
  <p style="font-size:15px; line-height:1.6;">
    Vi hör av oss hit så fort epaRadar går live på iOS och Android. Inget mer än så
    — inget spam, inga andra utskick under tiden.
  </p>
  <p style="font-size:15px; line-height:1.6;">
    Vill du inte längre stå med på listan? Svara på det här mejlet så tar vi bort din adress.
  </p>
  <p style="font-size:13px; color:${Colors.light.textSecondary}; margin-top:32px;">epaRadar · eparadar.se</p>
</div>
`;

const CONFIRMATION_TEXT = `Du är med på listan.

Vi hör av oss hit så fort epaRadar går live på iOS och Android. Inget mer än så — inget spam, inga andra utskick under tiden.

Vill du inte längre stå med på listan? Svara på det här mejlet så tar vi bort din adress.

epaRadar · eparadar.se`;

function json(status: number, body: Record<string, unknown>): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function clientIp(req: Request): string | null {
  const cloudflare = req.headers.get('cf-connecting-ip')?.trim();
  if (cloudflare) return cloudflare;
  const hops = req.headers.get('x-forwarded-for')?.split(',') ?? [];
  return hops[hops.length - 1]?.trim() || null;
}

async function humanVerified(token: string, ip: string): Promise<boolean> {
  const secret = Deno.env.get('TURNSTILE_SECRET_KEY');
  if (!secret) {
    console.error('TURNSTILE_SECRET_KEY is not set: every waitlist signup is refused');
    return false;
  }
  if (!token) return false;
  try {
    const response = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      body: new URLSearchParams({ secret, response: token, remoteip: ip }),
    });
    if (!response.ok) return false;
    const result = (await response.json()) as { success?: boolean };
    return result.success === true;
  } catch (err) {
    console.error('turnstile verify failed', err);
    return false;
  }
}

async function sendConfirmation(email: string): Promise<void> {
  const resendKey = Deno.env.get('RESEND_API_KEY');
  if (!resendKey) return;
  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${resendKey}` },
      body: JSON.stringify({
        from: `epaRadar <${CONTACT_EMAIL}>`,
        to: email.trim().toLowerCase(),
        subject: 'Du är med på listan',
        html: CONFIRMATION_HTML,
        text: CONFIRMATION_TEXT,
      }),
    });
    if (!response.ok) console.error('resend send failed', response.status, await response.text());
  } catch (err) {
    console.error('resend send failed', err);
  }
}

export default {
  fetch: withSupabase({ auth: 'none' }, async (req, ctx) => {
    if (req.method !== 'POST') return json(405, { error: 'Method not allowed' });
    const { email, token } = (await req.json().catch(() => ({}))) as {
      email?: unknown;
      token?: unknown;
    };
    const value = typeof email === 'string' ? email : '';

    const ip = clientIp(req);
    if (!ip) {
      console.error('waitlist join without a client address');
      return json(502, { error: FAIL });
    }

    if (!(await humanVerified(typeof token === 'string' ? token : '', ip))) {
      return json(403, { error: 'Kunde inte bekräfta att du är en människa. Försök igen.' });
    }

    const { data, error } = await ctx.supabaseAdmin.rpc('join_waitlist', {
      p_email: value,
      p_ip: ip,
    });
    if (error) {
      console.error('waitlist join failed', error.message);
      return json(502, { error: FAIL });
    }
    if (data === 'limited')
      return json(429, { error: 'För många försök. Vänta en stund och försök igen.' });
    if (data === 'ok') await sendConfirmation(value);
    else if (data !== 'duplicate') return json(400, { error: 'Ogiltig e-postadress.' });
    return json(200, { ok: true });
  }),
};
