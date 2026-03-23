# Spec kit goal Development Guidelines

Auto-generated from all feature plans. Last updated: 2026-03-23

## Active Technologies
- TypeScript 5.7 / React 19 + React Flow v12 (`@xyflow/react`), React 19, Vite 6, Ant Design 5, Tailwind CSS v4, XState v5 (existing) (002-visual-workflow-canvas)
- `localStorage` for canvas state auto-save/restore (002-visual-workflow-canvas)

- **Language**: TypeScript 5.7 — `strict: true`, `noImplicitAny: true`, `noUnusedLocals: true` (001-config-driven-workflow-builder)
- **Runtime / Build**: Node 22 LTS · Vite 6 · React 19
- **Workflow Engine**: XState v5 + `@xstate/react` v4
- **UI Library**: Ant Design v5 + `@ant-design/cssinjs` (CSS-in-JS)
- **Styling**: Tailwind CSS v4 — utilities layer only, preflight disabled to avoid Ant Design conflict
- **Storage**: `localStorage` — persists `stepData`, `currentStepId`, `history` keyed as `workflow:${schema.id}`
- **Testing**: Vitest 3 + `@testing-library/react` v16 · Playwright v1.50 (E2E)
- **Linting / Formatting**: ESLint (`@typescript-eslint/recommended`, `react-hooks/*`, `jsx-a11y/*`) + Prettier
- **Pre-commit**: Husky + lint-staged (ESLint fix → Prettier write on staged `.ts`/`.tsx` files)

## Project Structure

```text
src/
├── workflow/          # Engine: types, validator, XState machine factory, registry, React Context
├── components/        # WorkflowRenderer, WorkflowStepper, WorkflowNav, FallbackStep, step-types/
├── pages/             # Lazy-loaded WorkflowPage
├── styles/            # Design tokens (tokens.ts) + global.css (Tailwind import)
└── examples/          # Demo WorkflowSchema (sampleWorkflow.ts)

tests/
├── unit/              # Vitest + RTL
├── integration/       # Vitest + RTL (full WorkflowProvider tree)
└── e2e/               # Playwright specs
```

## Commands

```bash
pnpm run dev          # Vite dev server (http://localhost:5173)
pnpm run build        # tsc -b && vite build
pnpm run type-check   # tsc --noEmit — MUST report zero errors
pnpm run lint         # eslint --max-warnings 0 — MUST report zero warnings
pnpm run format:check # prettier --check
pnpm run test:run     # vitest run --coverage (≥80% line + branch required)
pnpm run test:e2e     # playwright test (requires build + preview)
```

## Code Style

- All source files in `src/` MUST be `.ts` or `.tsx` — no `.js` or `.jsx`.
- No `any` type without an inline `// CONSTITUTION-EXCEPTION: I — <reason>` comment.
- Component files: one default export per file, named to match the filename.
- Hooks: named `use*`, always in `src/workflow/context/` or collocated with their component.
- Separation of concerns: engine logic in `src/workflow/`, UI in `src/components/`, pages in `src/pages/`.
- Design tokens: import from `src/styles/tokens.ts`; no hard-coded hex values or spacing literals in components.
- XState: use `setup({ types, guards, actions })` pattern; no inline anonymous guard/action functions.
- Tailwind: use utility classes for layout/spacing; Ant Design components for all interactive UI elements.

## Architectural Decisions

- **WorkflowSchema → XState machine**: The `buildWorkflowMachine(schema)` factory in
  `src/workflow/engine/machine.ts` transforms the schema into an XState v5 `MachineConfig` at runtime.
- **React Context wraps XState actor**: `WorkflowProvider` calls `useMachine()` internally and
  places the result in Context. Step components consume `useWorkflow()` — they are XState-unaware.
- **Step components are pure**: They receive `(definition, workflowState, onDataChange)` as props.
  They MUST NOT call `useWorkflow()` or import the engine directly.
- **Schema validation at load time**: `validateSchema()` runs synchronously on `WorkflowProvider` mount.
  It throws `WorkflowSchemaError` for missing fields, duplicate IDs, invalid targets, and circular transitions.
- **Forward-state invalidation**: Back-navigation + data change clears all `stepData` after the edited step.

## Recent Changes
- 002-visual-workflow-canvas: Added TypeScript 5.7 / React 19 + React Flow v12 (`@xyflow/react`), React 19, Vite 6, Ant Design 5, Tailwind CSS v4, XState v5 (existing)

- 001-config-driven-workflow-builder: Initial plan — Config-Driven Workflow Builder with XState v5, Ant Design 5, Tailwind CSS v4, Vite 6, React 19, localStorage persistence.

<!-- MANUAL ADDITIONS START -->
<!-- MANUAL ADDITIONS END -->
