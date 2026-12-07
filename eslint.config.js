// Règles de lint communes à api/ et web/ : la CI échoue au moindre avertissement.
import js from '@eslint/js';
import vitest from '@vitest/eslint-plugin';
import prettier from 'eslint-config-prettier';
import reactHooks from 'eslint-plugin-react-hooks';
import tseslint from 'typescript-eslint';

// Interdit à une couche d'importer ce qui est au-dessus d'elle.
function couche(fichiers, interdits, message) {
  return {
    files: [fichiers],
    rules: { 'no-restricted-imports': ['error', { patterns: [{ group: interdits, message }] }] },
  };
}

export default tseslint.config(
  { ignores: ['**/dist/**', '**/node_modules/**', '**/coverage/**'] },
  {
    // Aucune règle ne se désactive dans le code : un commentaire eslint-disable est refusé.
    linterOptions: { noInlineConfig: true, reportUnusedDisableDirectives: 'error' },
  },
  js.configs.recommended,
  ...tseslint.configs.strictTypeChecked,
  {
    languageOptions: {
      parserOptions: {
        projectService: { allowDefaultProject: ['*.js'] },
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      'no-warning-comments': ['error', { terms: ['todo', 'fixme', 'xxx', 'hack'] }],
      // Express reconnaît un gestionnaire d'erreurs à ses quatre paramètres, même inutilisés.
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
    },
  },
  // Les couches de CLAUDE.md : chacune n'appelle que celles du dessous.
  couche('api/src/routes/**', ['**/donnees/*'], 'Une route appelle un service, jamais donnees/.'),
  couche(
    'api/src/services/**',
    ['**/routes/*', 'express'],
    'Un service ne connaît ni les routes ni Express.',
  ),
  couche(
    'api/src/donnees/**',
    ['**/services/*', '**/routes/*', 'express'],
    'donnees/ ne connaît ni les services, ni les routes, ni Express.',
  ),
  couche(
    'api/src/domaine/**',
    ['**/donnees/*', '**/services/*', '**/routes/*', 'express', 'pg', 'node:*'],
    "Le domaine ne dépend de rien : il se teste sans base ni Express, et l'écran le lit.",
  ),
  {
    // Ni Buffer ni process : commun/ transmet le domaine à l'écran, qui tourne dans le navigateur.
    files: ['api/src/domaine/**'],
    rules: { 'no-restricted-globals': ['error', 'Buffer', 'process'] },
  },
  couche('web/src/**', ['**/api/src/**'], "L'écran lit l'API par commun/, jamais son code."),
  {
    // Règles des hooks React : dépendances oubliées, hook appelé sous condition…
    files: ['web/**/*.{ts,tsx}'],
    extends: [reactHooks.configs.flat['recommended-latest']],
  },
  {
    files: ['**/tests/**/*.{ts,tsx}'],
    plugins: { vitest },
    rules: {
      ...vitest.configs.recommended.rules,
      'vitest/no-disabled-tests': 'error',
      'vitest/no-focused-tests': 'error',
    },
  },
  { files: ['**/*.js'], extends: [tseslint.configs.disableTypeChecked] },
  prettier,
);
