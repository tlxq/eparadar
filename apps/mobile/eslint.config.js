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

const unlabelledTap = {
  selector:
    'JSXElement[openingElement.name.name=/^(Pressable|TouchableOpacity|TouchableHighlight|TouchableWithoutFeedback)$/]:not(:has(JSXAttribute[name.name=/^(accessibilityLabel|accessible|aria-label|aria-hidden|importantForAccessibility)$/])):not(:has(JSXSpreadAttribute)):not(:has(JSXOpeningElement[name.name=/^(ThemedText|Text)$/]))',
  message:
    'A tap control with no text inside needs accessibilityLabel (or accessible={false} when its parent is the control), or a screen reader says only "button" (.claude/rules/design.md).',
};

const screenFiles = ['src/app/**/*.{ts,tsx}', 'src/features/**/*.{ts,tsx}'];
const screenIgnores = ['**/__tests__/**', '**/*.test.{ts,tsx}', 'src/lib/test-users.ts'];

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
    'No raw tap controls in screens. Use Button, IconButton, ListRow, Chip, ActionSheet or Tappable (a tappable card or tile) from @/components; a new tap part goes in apps/mobile/src/components (.claude/rules/design.md).',
};

const tokenProps =
  'Property[key.name=/^(fontSize|lineHeight|padding|paddingTop|paddingBottom|paddingLeft|paddingRight|paddingHorizontal|paddingVertical|paddingStart|paddingEnd|margin|marginTop|marginBottom|marginLeft|marginRight|marginHorizontal|marginVertical|marginStart|marginEnd|gap|rowGap|columnGap|borderRadius|borderTopLeftRadius|borderTopRightRadius|borderBottomLeftRadius|borderBottomRightRadius)$/]';

const tokenRules = [
  {
    selector:
      "Property[key.name='fontFamily'] > Literal, Property[key.name='fontFamily'] > MemberExpression[object.object.name='Fonts']",
    message:
      'No hand-set fonts. Use ThemedText with a type; a missing weight is added to Typography in packages/theme, not here.',
  },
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
    ignores: ['**/__tests__/**', '**/*.test.{ts,tsx}', 'src/lib/test-users.ts'],
    rules: {
      'no-restricted-syntax': ['error', ...noLiteralText, unlabelledTap],
    },
  },
  {
    files: screenFiles,
    ignores: [...chatExempt, ...screenIgnores],
    rules: {
      'no-restricted-imports': ['error', { paths: [chatImportPath, rawControlsPath] }],
    },
  },
  {
    files: chatExempt.filter((f) => !f.endsWith('api.ts')),
    ignores: screenIgnores,
    rules: {
      'no-restricted-imports': ['error', { paths: [rawControlsPath] }],
    },
  },
  {
    files: [...screenFiles, 'src/components/**/*.{ts,tsx}'],
    ignores: screenIgnores,
    rules: {
      'no-restricted-syntax': ['error', ...noLiteralText, unlabelledTap, ...tokenRules],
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
      'src/components/composer.tsx',
      'src/app/post/[[]id].tsx',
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
