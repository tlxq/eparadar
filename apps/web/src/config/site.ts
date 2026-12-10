import { CONTACT_EMAIL } from '@eparadar/legal';

const SUPABASE_URL =
  import.meta.env.PUBLIC_SUPABASE_URL || 'https://irdwhxbruxdbjfsmwcnp.supabase.co';

const TURNSTILE_SITE_KEY =
  process.env.VERCEL_ENV === 'production' ? '0x4AAAAAAGmM5p9gIkRvP6aB' : '1x00000000000000000000AA';

export const SITE = {
  url: 'https://www.eparadar.se',
  app: {
    deleteAccount: 'https://app.eparadar.se/delete-account',
  },
  contactEmail: CONTACT_EMAIL,
  routes: {
    home: '/',
    homeEn: '/en',
    privacy: '/integritetspolicy',
    terms: '/anvandarvillkor',
    community: '/communityregler',
    safety: '/sakerhet',
    deleteAccount: '/radera-konto',
    confirmEmail: '/bekrafta',
  },
  api: {
    waitlist: `${SUPABASE_URL}/functions/v1/join-waitlist`,
    verify: `${SUPABASE_URL}/auth/v1/verify`,
    publishableKey:
      import.meta.env.PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
      'sb_publishable_6s5T-aUW-0fp5jWT5890Hw_CPDx13De',
  },
  turnstileSiteKey: TURNSTILE_SITE_KEY,
  favicon: '/favicon.svg',
  wordmark: '/wordmark.svg',
  ogImage: '/og-image.jpg',
  ogImageEn: '/og-image-en.jpg',
} as const;

export const urlFor = (path: string) => `${SITE.url}${path === SITE.routes.home ? '' : path}`;
