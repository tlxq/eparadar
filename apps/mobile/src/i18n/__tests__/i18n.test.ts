import { describe, expect, it } from '@jest/globals';
import i18next from 'i18next';

import sv from '@/i18n/sv.json';

import { loadError, sentenceStart, t } from '@/i18n';

describe('i18n', () => {
  it('builds the load error', () => {
    expect(loadError('feed')).toBe('Kunde inte ladda flödet. Kolla nätet och testa igen.');
  });

  it('picks the plural form from the count', () => {
    expect(t('evening.spots', { count: 1 })).toBe('1 pin');
    expect(t('evening.spots', { count: 2 })).toBe('2 pins');
    expect(t('evening.spots', { count: 0 })).toBe('0 pins');
  });

  it('picks the plural form without Intl.PluralRules, as on Hermes', () => {
    const real = Intl.PluralRules;
    Object.defineProperty(Intl, 'PluralRules', { value: undefined, configurable: true });
    i18next.services.pluralResolver.clearCache();
    try {
      expect(t('evening.meetups', { count: 1 })).toBe('1 träff');
      expect(t('evening.meetups', { count: 3 })).toBe('3 träffar');
    } finally {
      Object.defineProperty(Intl, 'PluralRules', { value: real, configurable: true });
      i18next.services.pluralResolver.clearCache();
    }
  });

  it('says what failed and asks to test again (docs/ux.md, errors)', () => {
    const texts: string[] = [];
    const collect = (value: unknown): void => {
      if (typeof value === 'string') texts.push(value);
      else if (value && typeof value === 'object') Object.values(value).forEach(collect);
    };
    collect(sv);
    expect(texts.filter((text) => /försök igen|hoppsan|något gick fel/i.test(text))).toEqual([]);
  });

  it('uses the glossary words (docs/ux.md, words)', () => {
    const texts: string[] = [];
    const collect = (value: unknown): void => {
      if (typeof value === 'string') texts.push(value);
      else if (value && typeof value === 'object') Object.values(value).forEach(collect);
    };
    collect(sv);
    const old =
      /kompis|spökläg|(?<!-)\bpost(a|en|er|erna)?\b|placera|\bspot|pinnen|pinen|pingar|bygge/i;
    expect(texts.filter((text) => old.test(text))).toEqual([]);
  });

  it('starts a sentence with a capital', () => {
    expect(sentenceStart(t('days.today'))).toBe('I dag');
  });
});
