/** @jest-config-loader ts-node */
import type { Config } from 'jest';

const config: Config = {
  testEnvironment: 'node',
  roots: ['<rootDir>/src'],
  testMatch: ['**/*.test.ts'],
  moduleFileExtensions: ['ts', 'js', 'json'],
  transform: {
    '^.+\\.ts$': [
      'ts-jest',
      {
        // Inherit tsconfig.json (strict mode intact); only add Jest's global types.
        tsconfig: { types: ['node', 'jest'] },
      },
    ],
  },
  setupFilesAfterEnv: ['<rootDir>/src/test/setup.ts'],
  // Coverage is measured over all backend source, not only the files tests
  // happen to import, and `npm test` fails if any metric drops below 80%.
  collectCoverageFrom: ['src/**/*.ts', '!src/**/__tests__/**', '!src/test/**'],
  coverageThreshold: {
    global: {
      statements: 80,
      branches: 80,
      functions: 80,
      lines: 80,
    },
  },
  // mongodb-memory-server may download a MongoDB binary on first run.
  testTimeout: 60000,
};

export default config;
