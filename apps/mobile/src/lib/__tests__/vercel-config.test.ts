import { readFileSync } from 'node:fs';
import path from 'node:path';

import { describe, expect, it } from '@jest/globals';

const vercel = JSON.parse(readFileSync(path.join(__dirname, '../../../vercel.json'), 'utf8')) as {
  headers: { headers: { key: string; value: string }[] }[];
  rewrites: { source: string; destination: string }[];
};

describe('vercel.json', () => {
  it('tells search engines to skip every page of the web app', () => {
    expect(vercel.headers[0].headers).toContainEqual({ key: 'X-Robots-Tag', value: 'noindex' });
  });

  it('opens a shared polare link on its own screen, not on the not-found page', () => {
    const sources = vercel.rewrites.map((rewrite) => rewrite.source);
    expect(vercel.rewrites).toContainEqual({
      source: '/u/:username',
      destination: '/u/[username]',
    });
    expect(sources.indexOf('/u/:username')).toBeLessThan(sources.length - 1);
  });
});
