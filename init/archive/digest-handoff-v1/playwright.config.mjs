import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests/browser', timeout: 30000, fullyParallel: true, workers: 2,
  reporter: [['list'], ['json', { outputFile: 'test-results/browser-report.json' }]],
  use: { baseURL: 'http://127.0.0.1:5186', trace: 'retain-on-failure', screenshot: 'only-on-failure' },
  projects: [
    { name: 'desktop', use: { viewport: { width: 1600, height: 1100 } } },
    { name: 'mobile', use: { ...devices['iPhone 13'], defaultBrowserType: 'chromium' } },
  ],
  webServer: { command: 'npm run dev', url: 'http://127.0.0.1:5186', reuseExistingServer: true, timeout: 30000 },
});
