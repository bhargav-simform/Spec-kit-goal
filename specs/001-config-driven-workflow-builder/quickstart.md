# Quickstart: Config-Driven Workflow Builder

**Date**: 2026-03-23  
**Stack**: React 19 · Vite 6 · TypeScript 5.7 · XState v5 · Ant Design 5 · Tailwind CSS v4

---

## Prerequisites

| Tool | Required version |
|------|-----------------|
| Node | ≥ 22 LTS |
| pnpm | ≥ 9 (or npm ≥ 10 / yarn ≥ 4) |
| Git  | any modern version |

---

## 1. Bootstrap the project

```bash
pnpm create vite@latest workflow-builder --template react-ts
cd workflow-builder
```

---

## 2. Install dependencies

```bash
# Core runtime
pnpm add react react-dom
pnpm add xstate @xstate/react
pnpm add antd @ant-design/cssinjs
pnpm add tailwindcss

# Dev tooling
pnpm add -D typescript vite @vitejs/plugin-react
pnpm add -D eslint @eslint/js typescript-eslint
pnpm add -D eslint-plugin-react-hooks eslint-plugin-jsx-a11y
pnpm add -D prettier
pnpm add -D husky lint-staged
pnpm add -D vitest @vitest/coverage-v8 @testing-library/react @testing-library/user-event jsdom
pnpm add -D @playwright/test
```

---

## 3. Configure TypeScript (`tsconfig.json`)

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "lib": ["ES2022", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "moduleResolution": "bundler",
    "jsx": "react-jsx",
    "strict": true,
    "noImplicitAny": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noFallthroughCasesInSwitch": true,
    "allowImportingTsExtensions": true,
    "resolveJsonModule": true,
    "isolatedModules": true,
    "noEmit": true,
    "paths": {
      "@workflow/*": ["./src/workflow/*"],
      "@components/*": ["./src/components/*"]
    }
  },
  "include": ["src"],
  "references": [{ "path": "./tsconfig.node.json" }]
}
```

---

## 4. Configure Vite (`vite.config.ts`)

```typescript
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'path';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@workflow': resolve(__dirname, 'src/workflow'),
      '@components': resolve(__dirname, 'src/components'),
    },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ['react', 'react-dom'],
          xstate: ['xstate', '@xstate/react'],
          antd: ['antd', '@ant-design/cssinjs'],
        },
      },
    },
  },
});
```

---

## 5. Configure Tailwind CSS (`src/styles/global.css`)

```css
/* Import only the utilities layer — skip preflight to avoid Ant Design conflicts */
@import "tailwindcss" layer(utilities);
@source "../";
```

```typescript
// src/App.tsx — wrap with Ant Design StyleProvider
import { StyleProvider } from '@ant-design/cssinjs';
import { ConfigProvider } from 'antd';
import { Suspense, lazy } from 'react';
import antdTheme from './styles/tokens';
import './styles/global.css';

const WorkflowPage = lazy(() => import('./pages/WorkflowPage'));

export default function App() {
  return (
    <StyleProvider hashPriority="high">
      <ConfigProvider theme={antdTheme}>
        <Suspense fallback={<div className="flex h-screen items-center justify-center">Loading…</div>}>
          <WorkflowPage />
        </Suspense>
      </ConfigProvider>
    </StyleProvider>
  );
}
```

---

## 6. Configure Vitest (`vitest.config.ts`)

```typescript
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { resolve } from 'path';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@workflow': resolve(__dirname, 'src/workflow'),
      '@components': resolve(__dirname, 'src/components'),
    },
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./tests/setup.ts'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html', 'lcov'],
      thresholds: {
        lines: 80,
        branches: 80,
      },
      include: ['src/**/*.{ts,tsx}'],
      exclude: ['src/examples/**', 'src/styles/**', 'src/**/*.d.ts'],
    },
  },
});
```

---

## 7. Configure Playwright (`playwright.config.ts`)

```typescript
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: 'html',
  use: {
    baseURL: 'http://localhost:4173',
    trace: 'on-first-retry',
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'firefox',  use: { ...devices['Desktop Firefox'] } },
  ],
  webServer: {
    command: 'pnpm run build && pnpm run preview',
    url: 'http://localhost:4173',
    reuseExistingServer: !process.env.CI,
  },
});
```

---

## 8. Configure pre-commit hooks

```bash
pnpm exec husky init
```

`.husky/pre-commit`:
```sh
#!/bin/sh
. "$(dirname "$0")/_/husky.sh"
npx lint-staged
```

`.lintstagedrc`:
```json
{
  "*.{ts,tsx}": [
    "eslint --max-warnings 0 --fix",
    "prettier --write"
  ],
  "*.{json,css,md}": [
    "prettier --write"
  ]
}
```

---

## 9. Define a workflow schema

```typescript
// src/examples/sampleWorkflow.ts
import type { WorkflowSchema } from '@workflow/types';

export const sampleWorkflow: WorkflowSchema = {
  id: 'user-onboarding',
  initialStep: 'welcome',
  steps: [
    {
      id: 'welcome',
      type: 'info',
      label: 'Welcome',
      description: 'Introduction screen',
      metadata: {
        content: 'Welcome to the onboarding workflow. Click Next to begin.',
      },
      transitions: [{ target: 'account-type' }],
    },
    {
      id: 'account-type',
      type: 'form',
      label: 'Account Type',
      metadata: {
        fields: [
          {
            name: 'role',
            label: 'Role',
            fieldType: 'select',
            required: true,
            options: [
              { label: 'Admin', value: 'admin' },
              { label: 'User', value: 'user' },
            ],
          },
        ],
      },
      transitions: [
        {
          target: 'admin-setup',
          condition: (state) => state['account-type']?.['role'] === 'admin',
        },
        {
          target: 'user-setup',
          // no condition = unconditional fallback
        },
      ],
    },
    {
      id: 'admin-setup',
      type: 'form',
      label: 'Admin Setup',
      metadata: {
        fields: [{ name: 'department', label: 'Department', fieldType: 'text', required: true }],
      },
      transitions: [{ target: 'confirm' }],
    },
    {
      id: 'user-setup',
      type: 'form',
      label: 'User Setup',
      metadata: {
        fields: [{ name: 'team', label: 'Team', fieldType: 'text', required: true }],
      },
      transitions: [{ target: 'confirm' }],
    },
    {
      id: 'confirm',
      type: 'confirmation',
      label: 'Confirm',
      terminal: true,
      metadata: {
        sections: [
          {
            title: 'Your Selections',
            fields: [
              { stepId: 'account-type', fieldKey: 'role', label: 'Role' },
              { stepId: 'admin-setup',  fieldKey: 'department', label: 'Department' },
              { stepId: 'user-setup',   fieldKey: 'team', label: 'Team' },
            ],
          },
        ],
        confirmLabel: 'Complete Onboarding',
      },
      transitions: [],
    },
  ],
};
```

---

## 10. Mount the workflow

```typescript
// src/pages/WorkflowPage/WorkflowPage.tsx
import { WorkflowProvider } from '@workflow/context/WorkflowProvider';
import { createDefaultRegistry } from '@workflow/registry/defaultRegistry';
import { WorkflowRenderer } from '@components/WorkflowRenderer';
import { WorkflowStepper } from '@components/WorkflowStepper';
import { WorkflowNav } from '@components/WorkflowNav';
import { sampleWorkflow } from '../../examples/sampleWorkflow';

const registry = createDefaultRegistry();

export default function WorkflowPage() {
  return (
    <WorkflowProvider
      schema={sampleWorkflow}
      registry={registry}
      persistenceKey="onboarding-v1"
      onComplete={(state) => {
        console.log('Workflow complete:', state);
        // navigate('/success') or call an API here
      }}
    >
      <div className="mx-auto max-w-3xl px-4 py-8">
        <WorkflowStepper />
        <div className="mt-8">
          <WorkflowRenderer />
        </div>
        <div className="mt-6 flex justify-between">
          <WorkflowNav />
        </div>
      </div>
    </WorkflowProvider>
  );
}
```

---

## 11. Development commands

```bash
pnpm run dev          # Vite dev server on http://localhost:5173
pnpm run build        # Production build → dist/
pnpm run preview      # Serve production build on http://localhost:4173

pnpm run type-check   # tsc --noEmit (zero errors required)
pnpm run lint         # ESLint --max-warnings 0
pnpm run format:check # Prettier --check
pnpm run test         # Vitest unit + integration (watch mode)
pnpm run test:run     # Vitest single run with coverage
pnpm run test:e2e     # Playwright E2E (requires pnpm run build first)
```

Add to `package.json` scripts:
```json
{
  "scripts": {
    "dev": "vite",
    "build": "tsc -b && vite build",
    "preview": "vite preview",
    "type-check": "tsc --noEmit",
    "lint": "eslint src --ext .ts,.tsx --max-warnings 0",
    "format:check": "prettier --check \"src/**/*.{ts,tsx,css}\"",
    "format": "prettier --write \"src/**/*.{ts,tsx,css}\"",
    "test": "vitest",
    "test:run": "vitest run --coverage",
    "test:e2e": "playwright test"
  }
}
```

---

## 12. Registering a custom step type

```typescript
// Register a new 'signature' step type anywhere before WorkflowProvider renders
import SignatureStep from './components/step-types/SignatureStep/SignatureStep';

const registry = createDefaultRegistry();
registry.register('signature', SignatureStep);

// Then use it in your schema:
const step: StepDefinition = {
  id: 'sign-agreement',
  type: 'signature',   // ← resolved to SignatureStep at runtime
  label: 'Sign Agreement',
  transitions: [{ target: 'confirm' }],
};
```

---

## CI pipeline (GitHub Actions sketch)

```yaml
# .github/workflows/ci.yml
jobs:
  quality:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: pnpm/action-setup@v4
      - uses: actions/setup-node@v4
        with: { node-version: 22, cache: pnpm }
      - run: pnpm install --frozen-lockfile
      - run: pnpm run type-check          # Gate 1: zero TS errors
      - run: pnpm run lint                # Gate 2: zero ESLint warnings
      - run: pnpm run format:check        # Gate 3: no Prettier drift
      - run: pnpm run test:run            # Gate 4: tests + ≥80% coverage
      - run: pnpm run build               # Gate 5: bundle build succeeds
```
