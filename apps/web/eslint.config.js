import nextPlugin from '@next/eslint-plugin-next'
import reactHooks from 'eslint-plugin-react-hooks'
import globals from 'globals'
import root from '../../eslint.config.js'

export default [
  { ignores: ['.next', 'next-env.d.ts'] },
  ...root,
  reactHooks.configs.flat['recommended-latest'],
  {
    plugins: { '@next/next': nextPlugin },
    rules: {
      ...nextPlugin.configs.recommended.rules,
      ...nextPlugin.configs['core-web-vitals'].rules,
    },
  },
  {
    files: ['app/**', 'src/**'],
    languageOptions: { globals: { ...globals.browser } },
  },
  {
    // Frame loops mutate three.js objects in place; that is how react-three-fiber is meant to be used.
    files: ['src/scene/**'],
    rules: { 'react-hooks/immutability': 'off' },
  },
]
