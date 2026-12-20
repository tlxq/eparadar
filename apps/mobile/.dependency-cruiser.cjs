const shared = '^src/(components|constants|hooks|i18n|lib|store)/';

module.exports = {
  forbidden: [
    {
      name: 'shared-imports-feature',
      severity: 'error',
      comment:
        'Shared code (components, constants, hooks, i18n, lib, store) is used by many features, so it never imports one. Move the shared part down, or pass it in.',
      from: { path: shared, pathNot: '/__tests__/' },
      to: { path: '^src/(features|app)/' },
    },
    {
      name: 'feature-imports-screen',
      severity: 'error',
      comment: 'Screens in src/app import features, never the other way.',
      from: { path: '^src/(features|components|hooks|lib|store)/' },
      to: { path: '^src/app/' },
    },
    {
      name: 'no-circular',
      severity: 'error',
      comment:
        'Import cycles break hot reload and module order. Move the shared part to its own file.',
      from: { pathNot: '/__tests__/' },
      to: { circular: true },
    },
    {
      name: 'supabase-only-in-api',
      severity: 'error',
      comment:
        "Calls to supabase live in a feature's api.ts or in lib, and screens and hooks wrap them.",
      from: {
        path: '^src/(app|features|components|hooks|store)/',
        pathNot: [
          '/api\\.ts$',
          '/__tests__/',
          '^src/app/_layout\\.tsx$',
          '^src/hooks/use-realtime-table\\.ts$',
        ],
      },
      to: { path: '^src/lib/supabase\\.ts$' },
    },
    {
      name: 'not-to-test-utils',
      severity: 'error',
      comment: 'test-utils is for tests only.',
      from: { path: '^src/', pathNot: ['/__tests__/', '\\.test\\.tsx?$', '^src/test-utils/'] },
      to: { path: '^src/test-utils/' },
    },
  ],
  options: {
    doNotFollow: { path: 'node_modules' },
    exclude: { path: '(^|/)(node_modules|dist|\\.expo)/' },
    tsConfig: { fileName: 'tsconfig.json' },
    tsPreCompilationDeps: true,
    enhancedResolveOptions: {
      extensions: ['.web.tsx', '.web.ts', '.tsx', '.ts', '.js', '.json'],
      conditionNames: ['import', 'require', 'react-native', 'default'],
    },
  },
};
