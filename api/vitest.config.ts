import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

const envFile = fileURLToPath(new URL('.env', import.meta.url));
if (existsSync(envFile)) process.loadEnvFile(envFile);

const testDatabase =
  process.env.TEST_DATABASE_URL ?? 'postgresql://app:app_dev_password@localhost:5433/app_test';

// Tests wipe the database, so refuse to run against anything not clearly a test one.
if (!new URL(testDatabase).pathname.endsWith('_test')) {
  throw new Error('TEST_DATABASE_URL must name a database ending in "_test"');
}

export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts', 'src/**/*.test.ts'],
    globalSetup: ['tests/global-setup.ts'],
    fileParallelism: false,
    testTimeout: 20_000,
    env: {
      NODE_ENV: 'test',
      LOG_LEVEL: 'silent',
      APP_ORIGIN: 'http://localhost:51733',
      DATABASE_URL: testDatabase,
      JWT_SECRET: 'test-jwt-secret-that-is-at-least-32-characters',
      CSRF_SECRET: 'test-csrf-secret-that-is-at-least-32-characters',
    },
  },
});
