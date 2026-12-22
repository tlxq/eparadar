import { CONTACT_EMAIL } from '@eparadar/legal';
import { LIVE_SUPABASE_URL } from './supabase.mjs';

const SUPABASE_URL = import.meta.env.PUBLIC_SUPABASE_URL || LIVE_SUPABASE_URL;

const routes = {
  home: '/',
  homeEn: '/en',
  privacy: '/integritetspolicy',
  terms: '/anvandarvillkor',
  community: '/communityregler',
  safety: '/sakerhet',
  deleteAccount: '/radera-konto',
  confirmEmail: '/bekrafta',
  test: '/testa',
  invite: '/u',
  credits: '/credits',
  creditsEn: '/en/credits',
} as const;

export const SITE = {
  url: 'https://www.eparadar.se',
  app: {
    signUp: 'https://app.eparadar.se/sign-up',
    deleteAccount: 'https://app.eparadar.se/delete-account',
    web: 'https://app.eparadar.se',
    start: 'https://app.eparadar.se/start',
  },
  playTest: {
    group: 'https://groups.google.com/g/eparadar-testare',
    optIn: 'https://play.google.com/apps/testing/com.tlxq.eparadar',
  },
  contactEmail: CONTACT_EMAIL,
  routes,
  legal: [
    { href: routes.privacy, label: 'Integritetspolicy' },
    { href: routes.terms, label: 'Användarvillkor' },
    { href: routes.community, label: 'Communityregler' },
    { href: routes.safety, label: 'Säkerhet' },
    { href: routes.deleteAccount, label: 'Radera konto' },
  ],
  api: {
    verify: `${SUPABASE_URL}/auth/v1/verify`,
    publishableKey:
      import.meta.env.PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
      'sb_publishable_6s5T-aUW-0fp5jWT5890Hw_CPDx13De',
  },
  favicon: '/favicon.svg',
  icons: { small: '/icon-192.png', large: '/icon-512.png' },
  manifest: '/manifest.webmanifest',
  wordmark: '/wordmark.svg',
  ogImage: '/og-image.jpg',
  ogImageEn: '/og-image-en.jpg',
  ogImageInvite: '/og-image-u.jpg',
  ogImageAlt: 'epaRadar – livekarta för EPA och A-traktor',
} as const;

export const urlFor = (path: string) => `${SITE.url}${path === SITE.routes.home ? '' : path}`;
