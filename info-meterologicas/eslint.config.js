import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import tseslint from 'typescript-eslint'
import { defineConfig, globalIgnores } from 'eslint/config'

export default defineConfig([
  globalIgnores(['dist', 'coverage', 'node_modules']),

  // Código da aplicação (React + TypeScript)
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      js.configs.recommended,
      tseslint.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      ecmaVersion: 2022,
      globals: globals.browser,
    },
  },

  // Testes: globais do Jest e do Node
  {
    files: ['**/*.test.{ts,tsx}', 'test/**/*.{ts,tsx,js}'],
    languageOptions: {
      globals: { ...globals.jest, ...globals.node },
    },
    rules: {
      // Testes costumam exportar helpers junto de componentes de teste
      'react-refresh/only-export-components': 'off',
    },
  },

  // Funções serverless (api/) rodam em Node
  {
    files: ['api/**/*.ts'],
    languageOptions: {
      globals: globals.node,
    },
  },

  // Arquivos de configuração rodando em Node
  {
    files: ['*.config.{js,ts}'],
    languageOptions: {
      globals: globals.node,
    },
  },

  // Service Worker (escopo de worker, não de janela)
  {
    files: ['public/sw.js'],
    extends: [js.configs.recommended],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'script',
      globals: globals.serviceworker,
    },
  },
])
