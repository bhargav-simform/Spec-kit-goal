import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { resolve } from 'path';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@workflow': resolve(__dirname, 'src/workflow'),
      '@components': resolve(__dirname, 'src/components'),
      '@canvas': resolve(__dirname, 'src/canvas'),
    },
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./tests/setup.ts'],
    include: ['tests/unit/**/*.test.{ts,tsx}', 'tests/integration/**/*.test.{ts,tsx}'],
    exclude: ['tests/e2e/**'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html', 'lcov'],
      thresholds: {
        lines: 80,
        branches: 80,
      },
      include: ['src/**/*.{ts,tsx}'],
      exclude: [
        'src/examples/**',
        'src/styles/**',
        'src/**/*.d.ts',
        // Entry points — not testable in jsdom unit tests
        'src/main.tsx',
        'src/App.tsx',
        // Pure type declarations — no runtime executable code
        'src/workflow/types.ts',
      ],
    },
  },
});
