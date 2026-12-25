import { describe, expect, it } from '@jest/globals';

import { splitLinks } from '@/lib/links';

function links(text: string) {
  return splitLinks(text)
    .filter((part) => part.url)
    .map((part) => [part.text, part.url]);
}

describe('splitLinks', () => {
  it.each([
    ['https://example.com', [['https://example.com', 'https://example.com']]],
    ['http://exempel.se/a?b=1#c', [['http://exempel.se/a?b=1#c', 'http://exempel.se/a?b=1#c']]],
    ['HTTPS://Exempel.se', [['HTTPS://Exempel.se', 'HTTPS://Exempel.se']]],
    ['www.exempel.se', [['www.exempel.se', 'https://www.exempel.se']]],
    ['kolla www.exempel.se/bil nu', [['www.exempel.se/bil', 'https://www.exempel.se/bil']]],
    ['https://exempel.se:8080/x', [['https://exempel.se:8080/x', 'https://exempel.se:8080/x']]],
    ['(se www.exempel.se).', [['www.exempel.se', 'https://www.exempel.se']]],
    ['www.exempel.se, och mer', [['www.exempel.se', 'https://www.exempel.se']]],
    ['Se www.exempel.se!!!', [['www.exempel.se', 'https://www.exempel.se']]],
    [
      'https://sv.example.com/Bil_(2020) ok',
      [['https://sv.example.com/Bil_(2020)', 'https://sv.example.com/Bil_(2020)']],
    ],
    ['(https://example.com/a_(b))', [['https://example.com/a_(b)', 'https://example.com/a_(b)']]],
    [
      'a www.exempel.se b https://example.com',
      [
        ['www.exempel.se', 'https://www.exempel.se'],
        ['https://example.com', 'https://example.com'],
      ],
    ],
    [
      'https://xn--rksmrgs-5wao1o.se',
      [['https://xn--rksmrgs-5wao1o.se', 'https://xn--rksmrgs-5wao1o.se']],
    ],
  ])('links %j', (text, expected) => {
    expect(links(text)).toEqual(expected);
  });

  it.each([
    'javascript:alert(1)',
    'intent://scan/#Intent;scheme=zxing;end',
    'file:///etc/passwd',
    'tel:+46701234567',
    'mailto:a@example.com',
    'ftp://example.com',
    'exempel.se',
    'example.com/bil',
    'xwww.exempel.se',
    'ahttps://example.com',
    'https://',
    'www.',
    'www.exempel',
    'https://localhost',
    'https://192.168.0.1/admin',
    'https://bank.se@evil.example',
    'https://bank.se:pw@evil.example',
    'www.bank.se@evil.example',
    'https://exempel.se\\@evil.example',
    'https://exempel.se:99999999/x',
    'https://exempel.se:abc/x',
    'https://exämpel.se',
    'https://exаmple.com',
    'https://-exempel.se',
    'https://exempel..se',
    'https://exempel.se/a\u200Bb',
    'https://exempel.se/a\u202Eb',
    'https://exem\u2066pel.se',
    'https://exempel.se/\uDB40\uDC01x',
    'https://exempel.se/a"b',
    'https://exempel.se/<a>',
    `https://exempel.se/${'a'.repeat(2100)}`,
  ])('keeps %j as plain text', (text) => {
    expect(links(text)).toEqual([]);
  });

  it('returns the whole text as one plain part when it has no link', () => {
    expect(splitLinks('Hej alla!')).toEqual([{ text: 'Hej alla!' }]);
    expect(splitLinks('')).toEqual([{ text: '' }]);
  });

  it('always gives back exactly what was written', () => {
    const text = '  Se (www.exempel.se).\nOch https://example.com/x?y=1, tack!  ';
    expect(
      splitLinks(text)
        .map((part) => part.text)
        .join(''),
    ).toBe(text);
  });

  it.each([
    ['www.', 100_000],
    ['http://', 100_000],
    ['https://a.se/', 100_000],
    ['www.a.se ', 100_000],
    ['(', 100_000],
    ['www.a.se)', 100_000],
    ['a-', 100_000],
  ])('finishes fast on a hostile text of %j', (unit, length) => {
    const text = unit.repeat(Math.ceil(length / unit.length));
    const started = performance.now();
    const parts = splitLinks(text);
    expect(performance.now() - started).toBeLessThan(500);
    expect(parts.map((part) => part.text).join('')).toBe(text);
  });
});
