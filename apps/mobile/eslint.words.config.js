const json = require('@eslint/json').default;
const { jsonText, restrictedSyntax } = require('../../tools/word-rules.cjs');

module.exports = [
  {
    files: ['src/i18n/sv.json'],
    plugins: { json },
    language: 'json/json',
    rules: {
      'no-restricted-syntax': ['error', ...restrictedSyntax(jsonText)],
    },
  },
];
