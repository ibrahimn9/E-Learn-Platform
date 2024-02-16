module.exports = {
  root: true,
  env: { browser: true, es2022: true },
  parserOptions: { ecmaVersion: "latest", sourceType: "module" },
  settings: { react: { version: "18.2" } },
  extends: [
    "eslint:recommended",
    "plugin:react/recommended",
    "plugin:react/jsx-runtime",
    "plugin:react-hooks/recommended",
    "plugin:jsx-a11y/recommended",
    // turns off the rules Prettier takes care of
    "prettier",
  ],
  plugins: ["react-refresh"],
  ignorePatterns: ["dist", "node_modules"],
  rules: {
    "react-hooks/exhaustive-deps": "error",
    "react/no-array-index-key": "error",
    "react/prop-types": "off",
    "react-refresh/only-export-components": ["warn", { allowConstantExport: true }],
    "no-unused-vars": ["error", { args: "none", ignoreRestSiblings: true }],
    eqeqeq: ["error", "smart"],
    // `role` is also a prop of our own components (ProtectedRoute, AddAccountModal)
    "jsx-a11y/aria-role": ["error", { ignoreNonDOM: true }],
  },
  overrides: [
    { files: ["*.config.js", ".eslintrc.cjs"], env: { node: true } },
    // test helpers are never hot-reloaded
    {
      files: ["src/test/**", "**/*.test.{js,jsx}"],
      rules: { "react-refresh/only-export-components": "off" },
    },
  ],
};
