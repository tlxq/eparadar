import tsParser from '@typescript-eslint/parser';
import { restrictedSyntax, tsText } from '../../tools/word-rules.cjs';

export default [
  {
    files: ['src/**/*.ts'],
    languageOptions: { parser: tsParser },
    rules: {
      'no-restricted-syntax': ['error', ...restrictedSyntax(tsText)],
    },
  },
];
