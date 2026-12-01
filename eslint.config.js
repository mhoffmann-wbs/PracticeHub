import js from '@eslint/js';
import globals from 'globals';
import reactHooks from 'eslint-plugin-react-hooks';
import tseslint from 'typescript-eslint';

// Module boundaries (docs/architecture.md, "Rules that apply everywhere"):
// only src/data/ talks to Firebase, only src/runners/ creates workers.
const firebaseOnlyInData = {
  group: ['firebase', 'firebase/*', '@firebase/*'],
  message: 'Only src/data/ may import Firebase; use its functions instead.',
};
const workersOnlyInRunners = {
  selector: "NewExpression[callee.name='Worker']",
  message: 'Only src/runners/ may create Web Workers.',
};

export default tseslint.config(
  { ignores: ['dist', 'node_modules', 'test-results', 'playwright-report'] },
  {
    files: ['**/*.{ts,tsx}'],
    extends: [js.configs.recommended, ...tseslint.configs.recommended],
    languageOptions: { ecmaVersion: 2022, globals: globals.browser },
    plugins: { 'react-hooks': reactHooks },
    rules: {
      ...reactHooks.configs.recommended.rules,
      'no-restricted-imports': ['error', { patterns: [firebaseOnlyInData] }],
      'no-restricted-syntax': ['error', workersOnlyInRunners],
    },
  },
  {
    files: ['src/data/**/*.ts'],
    rules: { 'no-restricted-imports': 'off' },
  },
  {
    files: ['src/runners/**/*.ts'],
    rules: { 'no-restricted-syntax': 'off' },
  },
  {
    files: ['*.config.{js,ts}', 'scripts/**/*.ts', 'tests/e2e/**/*.ts', 'tests/rules/**/*.ts'],
    languageOptions: { globals: globals.node },
    // Node-side code (seeding, rules tests) talks to the emulators directly.
    rules: { 'no-restricted-imports': 'off' },
  },
);
