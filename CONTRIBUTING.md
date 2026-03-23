# Contributing to Config-Driven Workflow Builder

Thank you for your interest in contributing! This document describes the development workflow, conventions, and contribution process.

## Prerequisites

- **Node.js** ≥ 22
- **pnpm** ≥ 10 (`npm install -g pnpm`)

## Setup

```bash
cd workflow-builder
pnpm install
```

## Development

```bash
pnpm run dev          # Start Vite dev server
pnpm run type-check   # Run TypeScript type checker
pnpm run lint         # ESLint
pnpm run format       # Prettier (auto-fix)
pnpm run test         # Vitest watch mode
pnpm run test:run     # Vitest single run + coverage report
pnpm run test:e2e     # Playwright end-to-end tests
pnpm run build        # Production build
```

## Project Structure

```
src/
  workflow/
    engine/       # Validator, transition resolver, XState machine
    registry/     # ComponentRegistry + defaultRegistry
    context/      # WorkflowContext, useWorkflow, WorkflowProvider
    types.ts      # All TypeScript interfaces (source of truth)
    errors.ts     # Error classes
  components/
    step-types/   # InfoStep, FormStep, ConfirmationStep, ApprovalStep
    WorkflowRenderer/
    WorkflowNav/
    WorkflowStepper/
    FallbackStep/
  pages/
    WorkflowPage/ # Full-page assembly + ErrorBoundary
  examples/       # sampleWorkflow.ts (excluded from coverage)
  styles/         # global.css + tokens.ts (excluded from coverage)
tests/
  unit/           # Component + engine unit tests (Vitest)
  integration/    # End-to-end React rendering tests (Vitest + RTL)
  e2e/            # Browser-level tests (Playwright)
  setup.ts        # jsdom matchers + window.matchMedia mock
```

## Adding a New Step Type

1. Create `src/components/step-types/<TypeName>/<TypeName>.tsx` implementing `StepComponentProps`.
2. Export from an `index.ts` barrel.
3. Register in `src/workflow/registry/defaultRegistry.ts`:
   ```ts
   registry.register('<type-id>', MyNewStep);
   ```
4. Add unit tests in `tests/unit/components/step-types/<TypeName>.test.tsx`.

## Test Coverage Requirements

The CI pipeline enforces **≥ 80% line and branch coverage**. All new source files in `src/` (excluding `src/examples/` and `src/styles/`) must have accompanying unit tests.

## Pull Request Checklist

- [ ] `pnpm run type-check` passes with zero errors
- [ ] `pnpm run lint` passes
- [ ] `pnpm run format:check` passes (run `pnpm run format` to fix)
- [ ] `pnpm run test:run` passes with coverage ≥ 80%
- [ ] New step types are registered in `defaultRegistry.ts`
- [ ] Commit messages follow [Conventional Commits](https://www.conventionalcommits.org/)

## Code Style

- TypeScript strict mode — no `any` types
- Ant Design components for UI; Tailwind CSS utilities for layout
- Functional components only; no class components (ErrorBoundary excepted)
- XState v5 patterns — use `setup().createMachine()` factory

## Commit Message Format

```
<type>(<scope>): <description>

Types: feat | fix | test | refactor | docs | chore | ci
Examples:
  feat(engine): add conditional expression evaluator
  fix(FormStep): handle missing default values in select fields
  test(integration): add branching workflow scenario
```
