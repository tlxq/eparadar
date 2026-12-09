const expoConfig = require('eslint-config-expo/flat');
const eslintConfigPrettier = require('eslint-config-prettier');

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
    ignores: ['**/__tests__/**', '**/*.test.{ts,tsx}'],
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector:
            'Literal[value=/[Ff]örsök igen/], TemplateElement[value.raw=/[Ff]örsök igen/], JSXText[value=/[Ff]örsök igen/]',
          message: 'Write "Testa igen" (docs/ux.md, errors).',
        },
        {
          selector:
            'Literal[value=/[Hh]oppsan|[Nn]ågot gick fel/], TemplateElement[value.raw=/[Hh]oppsan|[Nn]ågot gick fel/], JSXText[value=/[Hh]oppsan|[Nn]ågot gick fel/]',
          message: 'Say what failed: "Kunde inte <vad>. Testa igen." (docs/ux.md, errors).',
        },
      ],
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
                'A field shows its label, not an example (docs/ux.md, fields). Placeholders only in search boxes and the message box: add the file to this list in eslint.config.js.',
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
