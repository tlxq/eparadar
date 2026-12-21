// @ts-check
import { defineConfig, fontProviders } from 'astro/config';

// https://astro.build/config
export default defineConfig({
  fonts: [
    {
      provider: fontProviders.fontsource(),
      name: 'Inter',
      cssVariable: '--font-inter',
      weights: [400, 500, 600, 700],
      styles: ['normal'],
      subsets: ['latin'],
      fallbacks: ['system-ui', 'sans-serif'],
    },
    {
      provider: fontProviders.fontsource(),
      name: 'Barlow Semi Condensed',
      cssVariable: '--font-barlow',
      weights: [700],
      styles: ['normal'],
      subsets: ['latin'],
      fallbacks: ['Inter', 'sans-serif'],
    },
    {
      provider: fontProviders.fontsource(),
      name: 'Familjen Grotesk',
      cssVariable: '--font-grotesk',
      weights: [500, 600, 700],
      styles: ['normal'],
      subsets: ['latin'],
      fallbacks: ['system-ui', 'sans-serif'],
    },
  ],
  vite: {
    server: {
      allowedHosts: true,
    },
  },
});
