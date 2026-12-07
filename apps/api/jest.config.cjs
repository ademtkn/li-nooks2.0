module.exports = {
  rootDir: ".",
  testEnvironment: "node",
  testMatch: ["<rootDir>/src/**/*.spec.ts"],
  transform: {
    "^.+\\.[tj]sx?$": ["ts-jest", { tsconfig: "tsconfig.test.json", diagnostics: false }],
  },
  transformIgnorePatterns: ["/node_modules/(?!\\.pnpm/path-to-regexp@|path-to-regexp/)"],
  moduleNameMapper: { "^@linooks/contracts$": "<rootDir>/../../packages/contracts/src/index.ts" },
  setupFiles: ["reflect-metadata"],
  clearMocks: true,
};
