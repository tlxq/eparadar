import astro from 'eslint-plugin-astro';
import tsParser from '@typescript-eslint/parser';
import { astroText, restrictedSyntax, tsText } from '../../tools/word-rules.cjs';

const script = 'JSXElement[openingElement.name.name="script"] *';
const english = 'Property[key.name="en"] *';

export default [
  ...astro.configs['flat/base'],
  {
    files: ['src/content/**/*.ts', 'src/config/**/*.ts'],
    languageOptions: { parser: tsParser },
    rules: {
      'no-restricted-syntax': ['error', ...restrictedSyntax(tsText, english)],
    },
  },
  {
    files: ['src/**/*.astro'],
    ignores: ['src/pages/en/**'],
    rules: {
      'no-restricted-syntax': ['error', ...restrictedSyntax(astroText, script)],
    },
  },
];
