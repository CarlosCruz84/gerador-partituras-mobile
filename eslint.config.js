// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require("eslint/config");
const expoConfig = require("eslint-config-expo/flat");
const globals = require("globals");

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ["dist/*", "android/*", "ios/*", "src/gerado/*", "amostra/*"],
  },
  {
    // Scripts de geração (Node.js, CommonJS).
    files: ["scripts/**/*.js"],
    languageOptions: { globals: globals.node, sourceType: "commonjs" },
  },
  {
    files: ["scripts/**/*.mjs", "test/**/*.js"],
    languageOptions: { globals: globals.node, sourceType: "module" },
  },
  {
    // Motor do WebView: script de navegador em ES5 (WebViews antigos), com o VexFlow global.
    files: ["motor/**/*.js"],
    languageOptions: { globals: { ...globals.browser, Vex: "readonly" }, sourceType: "script" },
    rules: { "no-var": "off", "no-unused-vars": ["warn", { caughtErrors: "none" }] },
  },
]);
