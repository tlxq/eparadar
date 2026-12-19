import { describe, expect, it } from '@jest/globals';

import { normalizeUsername, parsePolareLink, polareLink } from '@/features/friends/polare-link';

describe('polareLink', () => {
  it('builds the www link the app opens', () => {
    expect(polareLink('kim_t')).toBe('https://www.eparadar.se/u/kim_t');
  });
});

describe('normalizeUsername', () => {
  it('drops a leading @, spaces and capitals', () => {
    expect(normalizeUsername('  @Kim_T ')).toBe('kim_t');
  });
});

describe('parsePolareLink', () => {
  it('reads the links the app and the site make', () => {
    expect(parsePolareLink(polareLink('kim_t'))).toBe('kim_t');
    expect(parsePolareLink('https://eparadar.se/u/Kim.T/')).toBe('kim.t');
    expect(parsePolareLink('eparadar://u/kim_t')).toBe('kim_t');
    expect(parsePolareLink('https://www.eparadar.se/u/kim_t?utm=x')).toBe('kim_t');
  });

  it('refuses other sites, paths and bad names', () => {
    expect(parsePolareLink('https://example.com/u/kim_t')).toBeNull();
    expect(parsePolareLink('https://eparadar.se/testa')).toBeNull();
    expect(parsePolareLink('https://eparadar.se/u/k')).toBeNull();
    expect(parsePolareLink('https://eparadar.se/u/kim%20t')).toBeNull();
    expect(parsePolareLink('https://eparadar.se/u/%ZZ')).toBeNull();
    expect(parsePolareLink('K7P2QX')).toBeNull();
  });
});
