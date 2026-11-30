const path = require('path');
const { defineConfig } = require('@playwright/test');

module.exports = defineConfig({
  testDir: './tests/e2e',
  testMatch: /real-classroom\.spec\.js/,
  timeout: 60000,
  workers: 1,
  use: {
    baseURL: 'http://localhost:3000',
    headless: true,
  },
  webServer: [
    {
      command: 'node tests/e2e-server.js',
      cwd: path.resolve(__dirname, '../backend'),
      url: 'http://localhost:5000/api/health',
      reuseExistingServer: false,
      timeout: 60000,
    },
    {
      command: 'npm run start',
      url: 'http://localhost:3000',
      reuseExistingServer: true,
      timeout: 60000,
    },
  ],
});
