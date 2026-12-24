import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  timeout: 240_000,
  expect: { timeout: 30_000 },
  retries: 0,
  use: {
    // Match demo-auth cookie host (Next dev may canonicalize to localhost).
    baseURL: 'http://localhost:3024',
    trace: 'retain-on-failure',
    screenshot: 'off',
  },
  reporter: [['list']],
});