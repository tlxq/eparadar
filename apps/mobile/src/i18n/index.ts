import i18next from 'i18next';

import sv from './sv.json';

i18next.init({
  lng: 'sv',
  resources: { sv: { translation: sv } },
  initAsync: false,
  interpolation: { escapeValue: false },
});

export const t = i18next.t.bind(i18next);

type LoadThing = keyof typeof sv.loadThings;

export function loadError(thing: LoadThing) {
  return t('loadError', { thing: t(`loadThings.${thing}`) });
}

export function sentenceStart(text: string) {
  return text.charAt(0).toUpperCase() + text.slice(1);
}
