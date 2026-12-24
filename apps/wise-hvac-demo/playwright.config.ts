import path from 'path';
import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  timeout: 240_000,
  expect: { timeout: 30_000 },
  retries: 0,
  webServer: {
    command: 'pnpm exec next dev -p 3025',
    cwd: path.join(__dirname),
    port: 3025,
    reuseExistingServer: false,
    timeout: 180_000,
    env: {
      WISE_HVAC_DEMO_MODE: 'true',
      JWT_SECRET: 'e2e-test-secret',
      NEXT_PUBLIC_DEMO_MODE: 'true',
      API_INTERNAL_URL: 'http://127.0.0.1:3010/api',
    },
  },
  use: {
    // Match demo-auth cookie host (Next dev may canonicalize to localhost).
    baseURL: 'http://localhost:3025',
    trace: 'retain-on-failure',
    screenshot: 'off',
  },
  reporter: [['list']],
});