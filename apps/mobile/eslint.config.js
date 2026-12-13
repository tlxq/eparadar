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

const screenFiles = ['src/app/**/*.{ts,tsx}', 'src/features/**/*.{ts,tsx}'];
const screenIgnores = ['**/__tests__/**', '**/*.test.{ts,tsx}', 'src/features/dev/**'];

const chatImportPath = {
  name: '@/features/chat/api',
  importNames: ['createConversation'],
  message:
    'Start a chat with useStartChat from @/features/chat/use-start-chat: it also asks for notification permission.',
};

const rawControlsPath = {
  name: 'react-native',
  importNames: [
    'Pressable',
    'TouchableOpacity',
    'TouchableHighlight',
    'TouchableWithoutFeedback',
    'Button',
  ],
  message:
    'No raw tap controls in screens. Use Button, IconButton, ListRow, Chip or ActionSheet from @/components; a new tap part goes in apps/mobile/src/components (.claude/rules/design.md).',
};

const tokenProps =
  'Property[key.name=/^(fontSize|padding|paddingTop|paddingBottom|paddingLeft|paddingRight|paddingHorizontal|paddingVertical|paddingStart|paddingEnd|margin|marginTop|marginBottom|marginLeft|marginRight|marginHorizontal|marginVertical|marginStart|marginEnd|gap|rowGap|columnGap|borderRadius|borderTopLeftRadius|borderTopRightRadius|borderBottomLeftRadius|borderBottomRightRadius)$/]';

const tokenRules = [
  {
    selector: `${tokenProps} > Literal[raw=/[1-9]/], ${tokenProps} > UnaryExpression > Literal[raw=/[1-9]/]`,
    message:
      'No number literals for spacing, corners or font size. Use Spacing and Radius from @/constants/theme, and ThemedText with a type for text (0 is fine). A missing step is added to packages/theme, not here.',
  },
  {
    selector: 'Literal[value=/^#([0-9a-fA-F]{4}|[0-9a-fA-F]{8})$/]',
    message:
      'No alpha hex colours. Use useTheme() colours, or Overlay from @/constants/theme for scrims; a new colour goes in packages/theme/src/colors.ts.',
  },
  {
    selector: 'Literal[value=/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/]',
    message:
      'No hex colours in screens. Use useTheme() colours; a new colour goes in packages/theme/src/colors.ts for light and dark.',
  },
];

// Existing files that still break the three rules above: the cleanup backlog. Fix a file, then remove it here.
const rawControlBacklog = [
  'src/app/cars/[[]id]/index.tsx',
  'src/app/(tabs)/profile.tsx',
  'src/app/person/[[]id].tsx',
  'src/features/chat/components/meetup-card.tsx',
  'src/features/chat/components/message-bubble.tsx',
  'src/features/feed/components/on-map-row.tsx',
  'src/features/feed/components/share-sheet.tsx',
  'src/features/feed/components/comment-list.tsx',
  'src/features/feed/components/shared-post-card.tsx',
  'src/features/feed/components/reaction-bar.tsx',
  'src/features/feed/components/post-item.tsx',
  'src/features/map/car-color-picker.tsx',
  'src/features/map/spot-photo-strip.tsx',
  'src/features/map/components/map-action-bar.tsx',
  'src/features/map/components/map-layers-button.tsx',
  'src/features/map/components/map-top-bar.tsx',
  'src/features/map/components/map-list-button.tsx',
  'src/features/moderation/report-sheet.tsx',
  'src/features/profile/components/post-grid.tsx',
  'src/features/profile/components/car-form.tsx',
  'src/features/profile/components/settings-rows.tsx',
  'src/features/profile/components/profile-parts.tsx',
];

const tokenBacklog = [
  'src/app/delete-account.tsx',
  'src/app/(auth)/login.tsx',
  'src/app/(tabs)/chat.tsx',
  'src/app/(tabs)/profile.tsx',
  'src/app/friends/nearby.tsx',
  'src/features/chat/components/image-preview.tsx',
  'src/features/chat/components/message-bubble.tsx',
  'src/features/feed/components/on-map-row.tsx',
  'src/features/friends/components/radar-hero.tsx',
  'src/features/friends/components/redeem-result.tsx',
  'src/features/map/map-style.ts',
  'src/features/feed/components/reaction-bar.tsx',
];

const chatExempt = [
  'src/features/chat/use-start-chat.ts',
  'src/app/chat/new.tsx',
  'src/features/chat/api.ts',
];

module.exports = [
  ...expoConfig,
  eslintConfigPrettier,
  {
    ignores: ['dist/*', '.expo/*', 'src/features/map/maplibre-inline.generated.ts'],
  },
  {
    files: ['src/**/*.{ts,tsx}'],
    ignores: chatExempt,
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [chatImportPath],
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
    files: screenFiles,
    ignores: [...chatExempt, ...rawControlBacklog, ...screenIgnores],
    rules: {
      'no-restricted-imports': ['error', { paths: [chatImportPath, rawControlsPath] }],
    },
  },
  {
    files: chatExempt.filter((f) => !f.endsWith('api.ts')),
    ignores: [...rawControlBacklog, ...screenIgnores],
    rules: {
      'no-restricted-imports': ['error', { paths: [rawControlsPath] }],
    },
  },
  {
    files: screenFiles,
    ignores: [...tokenBacklog, ...screenIgnores],
    rules: {
      'no-restricted-syntax': ['error', ...noLiteralText, ...tokenRules],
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
