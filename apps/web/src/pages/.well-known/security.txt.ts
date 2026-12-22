import type { APIRoute } from 'astro';
import { SITE } from '../../config/site';

const YEAR_MS = 365 * 24 * 60 * 60 * 1000;

export const GET: APIRoute = () => {
  const expires = new Date(Date.now() + YEAR_MS).toISOString().replace(/\.\d+Z$/, 'Z');
  return new Response(
    [
      `Contact: mailto:${SITE.contactEmail}`,
      `Expires: ${expires}`,
      'Preferred-Languages: sv, en',
      `Canonical: ${SITE.url}/.well-known/security.txt`,
      '',
    ].join('\n'),
    { headers: { 'Content-Type': 'text/plain; charset=utf-8' } },
  );
};
