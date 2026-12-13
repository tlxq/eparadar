import { describe, expect, it } from '@jest/globals';
import i18next from 'i18next';

import { communityRules, privacyPolicy, safety, termsOfUse } from '@eparadar/legal';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import sv from '@/i18n/sv.json';

import { loadError, sentenceStart, t } from '@/i18n';

const OLD_WORDS_SOURCE =
  'kompis|spökläg|(?<!-)\\bpost(a|ade|en|er|erna)?\\b|placera|\\bspot|pinnen|pinen|pingar|\\bbygge(t|n)?\\b|position';
const OLD_WORDS = new RegExp(OLD_WORDS_SOURCE, 'i');
const OLD_WORDS_ALL = new RegExp(OLD_WORDS_SOURCE, 'gi');

const LANDING = 'apps/web/src/content/landing.ts';
const STORE_DOCS = ['docs/store-listing-sv.md', 'docs/play-background-location-declaration-sv.md'];

const ALLOWED: { file: string; word: string }[] = [];

const texts = (root: unknown): string[] => {
  const out: string[] = [];
  const collect = (value: unknown): void => {
    if (typeof value === 'string') out.push(value);
    else if (value && typeof value === 'object') Object.values(value).forEach(collect);
  };
  collect(root);
  return out;
};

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
      expect(t('evening.meetups', { count: 1 })).toBe('1 häng');
      expect(t('evening.meetups', { count: 3 })).toBe('3 häng');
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
    expect(texts(sv).filter((text) => OLD_WORDS.test(text))).toEqual([]);
  });

  it('uses the glossary words in the legal texts, the landing page and the store docs', () => {
    const root = join(__dirname, '../../../../..');
    const sources: Record<string, string[]> = {
      'packages/legal': texts({ privacyPolicy, termsOfUse, communityRules, safety }),
    };
    const landing = readFileSync(join(root, LANDING), 'utf8');
    sources[LANDING] = landing.slice(0, landing.indexOf('\n  en: {')).split('\n');
    for (const doc of STORE_DOCS) {
      sources[doc] = readFileSync(join(root, doc), 'utf8').split('\n');
    }
    const found = Object.entries(sources).flatMap(([file, lines]) =>
      lines.flatMap((line) =>
        (line.match(OLD_WORDS_ALL) ?? [])
          .filter(
            (word) =>
              !ALLOWED.some((rule) => rule.file === file && rule.word === word.toLowerCase()),
          )
          .map((word) => `${file}: ${word}`),
      ),
    );
    expect(found).toEqual([]);
  });

  it('starts a sentence with a capital', () => {
    expect(sentenceStart(t('days.today'))).toBe('I dag');
  });
});
