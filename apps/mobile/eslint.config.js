const expoConfig = require('eslint-config-expo/flat');
const eslintConfigPrettier = require('eslint-config-prettier');

const sv = 'src/i18n/sv.json and t() (docs/decisions/i18n.md)';

const noLiteralText = [
  {
    selector: 'JSXText[value=/\\p{L}/u]',
    message: `Text on screen comes from ${sv}.`,
  },
  {
    selector:
      'JSXAttribute[name.name=/^(accessibilityLabel|accessibilityHint|title|subtitle|label|placeholder|message|text|description|hint)$/] > Literal[value=/\\p{L}/u]',
    message: `Labels and titles come from ${sv}.`,
  },
  {
    selector: 'Literal[value=/[åäöÅÄÖ]/], TemplateElement[value.raw=/[åäöÅÄÖ]/]',
    message: `Swedish text goes in ${sv}.`,
  },
];

module.exports = [
  ...expoConfig,
  eslintConfigPrettier,
  {
    ignores: ['dist/*', '.expo/*', 'src/features/map/maplibre-inline.generated.ts'],
  },
  {
    files: ['src/**/*.{ts,tsx}'],
    ignores: [
      'src/features/chat/use-start-chat.ts',
      'src/app/chat/new.tsx',
      'src/features/chat/api.ts',
    ],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [
            {
              name: '@/features/chat/api',
              importNames: ['createConversation'],
              message:
                'Start a chat with useStartChat from @/features/chat/use-start-chat: it also asks for notification permission.',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['src/**/*.{ts,tsx}'],
    ignores: ['**/__tests__/**', '**/*.test.{ts,tsx}', 'src/features/dev/**'],
    rules: {
      'no-restricted-syntax': ['error', ...noLiteralText],
    },
  },
  {
    files: ['src/**/*.tsx'],
    ignores: [
      '**/__tests__/**',
      'src/app/(tabs)/chat.tsx',
      'src/app/chat/new.tsx',
      'src/app/chat/[[]id].tsx',
      'src/app/group/add-members.tsx',
      'src/app/post/new.tsx',
      'src/features/feed/components/comment-composer.tsx',
      'src/features/chat/components/image-preview.tsx',
    ],
    rules: {
      'react/forbid-component-props': [
        'error',
        {
          forbid: [
            {
              propName: 'placeholder',
              message:
                'A field shows its label, not an example (docs/ux.md, fields). Placeholders only in search boxes and the message, post and comment boxes: add the file to this list in eslint.config.js.',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['src/hooks/use-color-scheme.web.ts'],
    rules: {
      'react-hooks/set-state-in-effect': 'off',
    },
  },
  {
    files: ['**/__tests__/**/*.{ts,tsx}', '**/*.test.{ts,tsx}'],
    rules: {
      'import/first': 'off',
      '@typescript-eslint/no-require-imports': 'off',
      'no-restricted-syntax': [
        'error',
        {
          selector: "NewExpression[callee.name='QueryClient']",
          message:
            'Use createTestQueryClient or QueryWrapper from @/test-utils/query-client: its gcTime Infinity lets Jest exit instead of waiting 5 minutes for the cache timer.',
        },
      ],
    },
  },
];
