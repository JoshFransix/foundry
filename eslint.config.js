import js from '@eslint/js'
import globals from 'globals'
import tseslint from 'typescript-eslint'

export default tseslint.config(
  {
    ignores: ['**/node_modules', '**/dist', '**/.next', '**/generated', 'packages/contracts/**'],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    languageOptions: { globals: { ...globals.node } },
    rules: {
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
      '@typescript-eslint/consistent-type-imports': 'error',
    },
  },
  {
    // Nest resolves constructor injection from emitted metadata, so injected classes need value imports.
    files: ['apps/indexer/**/*.ts'],
    rules: { '@typescript-eslint/consistent-type-imports': 'off' },
  },
)
