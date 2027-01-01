import { defineConfig } from '@playwright/test';
/** Journeys run on the finished build, at phone size, in the Chrome that is already on this computer. */
export default defineConfig({
  testDir: 'tests/e2e', fullyParallel: true, workers: process.env.CI ? 2 : 6, timeout: process.env.CI ? 60000 : 25000, expect: { timeout: 4000 }, reporter: 'line', outputDir: 'tests/results',
  use: { baseURL: 'http://localhost:4173', channel: 'chrome', viewport: { width: 390, height: 844 }, hasTouch: true, reducedMotion: 'reduce', actionTimeout: 4000, trace: 'off' },
  webServer: { command: 'npm run build && npx vite preview --port 4173 --strictPort', port: 4173, reuseExistingServer: false, timeout: 60000 },
} as Parameters<typeof defineConfig>[0]);
