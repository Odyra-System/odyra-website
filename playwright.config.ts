import { defineConfig } from '@playwright/test';

// Nel contenitore di sviluppo non c'è GPU: Chrome usa SwiftShader (lento ma fedele per immagini e logica).
// Le misure di fluidità vere si fanno sul PC, non qui.
export default defineConfig({
  testDir: 'tests',
  timeout: 90_000,
  workers: 1,
  use: {
    baseURL: 'http://localhost:4173',
    viewport: { width: 1280, height: 720 },
    launchOptions: {
      executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome',
      args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
    },
  },
  webServer: { command: 'npx vite preview --port 4173 --strictPort', port: 4173, reuseExistingServer: true },
});
