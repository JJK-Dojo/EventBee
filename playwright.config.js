import { defineConfig } from '@playwright/test';

export default defineConfig({
  use: {
    baseURL: 'https://9000-firebase-bktill09febforpwa-1770736413212.cluster-edb2jv34dnhjisxuq5m7l37ccy.cloudworkstations.dev'
  },
  reporter: [
    ['html', { open: 'always' }],
    ['json', { outputFile: 'test-results.json' }]
  ]
});
