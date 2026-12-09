import '@supabase/functions-js/edge-runtime.d.ts';
import { withSupabase } from '@supabase/server';
import type { SupabaseClient } from '@supabase/supabase-js';

const MODERATION_ADDRESS = Deno.env.get('MODERATION_ADDRESS') ?? 'contact@eparadar.se';

const REASONS: Record<string, string> = {
  hat: 'Hat eller kränkningar',
  sexuellt: 'Sexuellt innehåll',
  hot: 'Hot eller våld',
  mobbning: 'Mobbning',
  spam: 'Spam eller bedrägeri',
  farligt: 'Farligt beteende',
  under15: 'Verkar vara under 15 år',
  annat: 'Annat',
};

function json(status: number, body: Record<string, unknown>): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function htmlTable(rows: [string, string][]): string {
  return `<table>${rows
    .map(([key, value]) => `<tr><th align="left">${key}</th><td>${escapeHtml(value)}</td></tr>`)
    .join('')}</table>`;
}

function sendMail(resendKey: string, subject: string, html: string): Promise<Response | null> {
  return fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${resendKey}` },
    body: JSON.stringify({
      from: `epaRadar <${MODERATION_ADDRESS}>`,
      to: [MODERATION_ADDRESS],
      subject,
      html,
    }),
  }).catch(() => null);
}

async function mailProblem(admin: SupabaseClient, resendKey: string, problemId: string): Promise<Response> {
  const { data: problem } = await admin
    .from('problem_reports')
    .select(
      'message, screen, app_version, device, screenshot_path, created_at, expires_at, reporter:profiles!problem_reports_reporter_id_fkey(username)',
    )
    .eq('id', problemId)
    .maybeSingle();
  if (!problem) return json(404, { error: 'Rapporten hittades inte' });

  let picture = '';
  if (problem.screenshot_path) {
    const seconds = Math.max(
      60,
      Math.floor((new Date(problem.expires_at).getTime() - Date.now()) / 1000),
    );
    const { data: signed } = await admin.storage
      .from('problem-screenshots')
      .createSignedUrl(problem.screenshot_path, seconds);
    if (signed?.signedUrl) {
      picture = `<p><a href="${escapeHtml(signed.signedUrl)}">Öppna bilden</a> (raderas ${escapeHtml(problem.expires_at.slice(0, 10))})</p>`;
    }
  }

  const reporter = (problem.reporter as { username?: string } | null)?.username ?? 'okänd';
  const html = `${htmlTable([
    ['Vad hände', problem.message],
    ['Skärm', problem.screen ?? ''],
    ['Version', problem.app_version ?? ''],
    ['Telefon', problem.device ?? ''],
    ['Av', `@${reporter}`],
    ['Tid', problem.created_at],
  ])}${picture}`;

  const subject = `Problem: ${problem.message.replace(/\s+/g, ' ').slice(0, 60)}`;
  const response = await sendMail(resendKey, subject, html);
  if (!response?.ok) {
    await admin.rpc('release_problem_mail', { p_problem_id: problemId });
    return json(502, { error: 'E-post kunde inte skickas' });
  }
  return json(200, { sent: true });
}

export default {
  fetch: withSupabase({ auth: ['secret'] }, async (req, ctx) => {
    const {
      report_id: reportId,
      rolled_up: rolledUp = [],
      problem_id: problemId,
    } = (await req.json().catch(() => ({}))) as {
      report_id?: string;
      rolled_up?: string[];
      problem_id?: string;
    };
    if (!reportId && !problemId) return json(400, { error: 'report_id eller problem_id saknas' });

    const resendKey = Deno.env.get('RESEND_API_KEY');
    if (!resendKey) return json(200, { skipped: 'RESEND_API_KEY saknas' });

    const admin = ctx.supabaseAdmin;
    if (problemId) return await mailProblem(admin, resendKey, problemId);
    if (!reportId) return json(400, { error: 'report_id saknas' });
    const ids = [reportId, ...rolledUp];
    const { data, error } = await admin
      .from('reports')
      .select(
        'id, target_type, target_id, reason, details, snapshot, created_at, reporter:profiles!reports_reporter_id_fkey(username), reported:profiles!reports_reported_user_id_fkey(id, username)',
      )
      .in('id', ids);
    if (error || !data) return json(404, { error: 'Rapporterna hittades inte' });

    const reports = ids.flatMap((id) => data.filter((row) => row.id === id));
    const main = reports[0];
    if (!main) return json(404, { error: 'Rapporten hittades inte' });

    const tables = reports.map((report) => {
      const reporter = (report.reporter as { username?: string } | null)?.username ?? 'okänd';
      const reported = report.reported as { id?: string; username?: string } | null;
      const rows: [string, string][] = [
        ['Anledning', REASONS[report.reason] ?? report.reason],
        ['Typ', `${report.target_type} ${report.target_id}`],
        ['Rapporterad', `@${reported?.username ?? 'okänd'} (${reported?.id ?? '-'})`],
        ['Av', `@${reporter}`],
        ['Innehåll', report.snapshot ?? ''],
        ['Kommentar', report.details ?? ''],
        ['Tid', report.created_at],
      ];
      return htmlTable(rows);
    });
    const extra =
      reports.length > 1
        ? `<p>${reports.length - 1} ${reports.length === 2 ? 'rapport' : 'rapporter'} till sedan förra mejlet.</p>`
        : '';
    const html = `${tables[0]}${extra}${tables.slice(1).join('<hr>')}`;

    const response = await sendMail(
      resendKey,
      `Rapport: ${REASONS[main.reason] ?? main.reason} (${main.target_type})`,
      html,
    );
    if (!response?.ok) {
      await admin.rpc('release_report_mail', { p_report_ids: ids });
      return json(502, { error: 'E-post kunde inte skickas' });
    }

    return json(200, { sent: true });
  }),
};
