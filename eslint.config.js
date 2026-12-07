import js from '@eslint/js';
import globals from 'globals';
import reactHooks from 'eslint-plugin-react-hooks';
import tseslint from 'typescript-eslint';

// Module boundaries (docs/architecture.md, "Rules that apply everywhere"):
// only src/data/ talks to Firebase, only src/live/net/ to Trystero, only src/runners/ creates workers.
const firebaseOnlyInData = {
  group: ['firebase', 'firebase/*', '@firebase/*'],
  message: 'Only src/data/ may import Firebase; use its functions instead.',
};
const trysteroOnlyInLiveNet = {
  group: ['trystero', '@trystero-p2p/*'],
  message: 'Only src/live/net/ may import Trystero; use the Transport interface instead.',
};
const workersOnlyInRunners = {
  selector: "NewExpression[callee.name='Worker']",
  message: 'Only src/runners/ may create Web Workers.',
};
// An effect written as `() => something()` returns that call's value, which React then treats as
// the cleanup function (a smooth scrollIntoView returns a promise and crashed the quiz player).
const effectsReturnNothing = {
  selector: "CallExpression[callee.name='useEffect'] > ArrowFunctionExpression:first-child[body.type!='BlockStatement'][body.operator!='void']",
  message: 'Use a block body (or `void`) for effects, so they never return a non-function value.',
};

// The browser's own dialogs look foreign and block the page; src/ui/Confirm.tsx has the app's.
const browserDialogs = ['alert', 'confirm', 'prompt'];
const noBrowserDialogs = {
  'no-restricted-globals': ['error', ...browserDialogs.map((name) => ({ name, message: 'Use useConfirm/usePrompt (src/ui/Confirm.tsx) or a toast.' }))],
  'no-restricted-properties': ['error', ...browserDialogs.map((property) => ({ object: 'window', property, message: 'Use useConfirm/usePrompt (src/ui/Confirm.tsx) or a toast.' }))],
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
      'no-restricted-imports': ['error', { patterns: [firebaseOnlyInData, trysteroOnlyInLiveNet] }],
      'no-restricted-syntax': ['error', workersOnlyInRunners, effectsReturnNothing],
      // `const { id, ...rest } = x` is the idiomatic way to drop a field.
      '@typescript-eslint/no-unused-vars': ['error', { ignoreRestSiblings: true }],
      ...noBrowserDialogs,
    },
  },
  {
    files: ['src/ui/Confirm.tsx'],
    rules: { 'no-restricted-properties': 'off' },
  },
  {
    files: ['src/data/**/*.ts'],
    rules: { 'no-restricted-imports': ['error', { patterns: [trysteroOnlyInLiveNet] }] },
  },
  {
    files: ['src/live/net/**/*.ts'],
    rules: { 'no-restricted-imports': ['error', { patterns: [firebaseOnlyInData] }] },
  },
  {
    files: ['src/runners/**/*.ts'],
    rules: { 'no-restricted-syntax': ['error', effectsReturnNothing] },
  },
  {
    files: ['*.config.{js,ts}', 'scripts/**/*.ts', 'tests/e2e/**/*.ts', 'tests/rules/**/*.ts'],
    languageOptions: { globals: globals.node },
    // Node-side code (seeding, rules tests) talks to the emulators directly.
    rules: { 'no-restricted-imports': 'off' },
  },
);
