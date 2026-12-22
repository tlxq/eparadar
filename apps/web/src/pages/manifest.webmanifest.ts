import type { APIRoute } from 'astro';
import { Colors } from '@eparadar/theme/colors';
import { SITE } from '../config/site';

export const GET: APIRoute = () =>
  new Response(
    JSON.stringify({
      name: 'epaRadar',
      short_name: 'epaRadar',
      description: 'Livekarta för EPA och A-traktor.',
      lang: 'sv',
      start_url: SITE.routes.home,
      display: 'browser',
      background_color: Colors.dark.background,
      theme_color: Colors.dark.background,
      icons: [
        { src: SITE.icons.small, sizes: '192x192', type: 'image/png' },
        { src: SITE.icons.large, sizes: '512x512', type: 'image/png' },
      ],
    }),
    { headers: { 'Content-Type': 'application/manifest+json' } },
  );
