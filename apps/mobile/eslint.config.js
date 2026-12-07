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
    ignores: ['src/features/chat/use-start-chat.ts', 'src/app/chat/new.tsx', 'src/lib/api.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [
            {
              name: '@/lib/api',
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
