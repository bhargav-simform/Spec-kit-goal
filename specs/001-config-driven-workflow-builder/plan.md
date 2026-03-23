# Implementation Plan: Config-Driven Workflow Builder

**Branch**: `001-config-driven-workflow-builder` | **Date**: 2026-03-23 | **Spec**: [spec.md](./spec.md)  
**Input**: Feature specification from `/specs/001-config-driven-workflow-builder/spec.md`

## Summary

A frontend web application where the entire UI structure, step rendering, and navigation
logic are derived at runtime from a strongly typed `WorkflowSchema` object. The system
uses XState v5 as the workflow engine (with the machine config built dynamically from the
schema), exposes the actor via React Context, and resolves each step's UI component
through a pluggable `ComponentRegistry`. Ant Design 5 provides the UI component library;
Tailwind CSS v4 handles layout and spacing utilities. Workflow state is persisted to
`localStorage` between sessions; circular schemas are rejected at load time via
depth-first cycle detection.

## Technical Context

**Language/Version**: TypeScript 5.7 (strict mode: `strict: true`, `noImplicitAny: true`)  
**Runtime/Build**: Node 22 LTS · Vite 6 · React 19  
**Primary Dependencies**:
- `xstate` v5 + `@xstate/react` v4 — workflow state machine engine
- `antd` v5 — UI component library (Steps, Form, Button, Result, etc.)
- `tailwindcss` v4 — utility-class layout/spacing (preflight disabled to avoid Ant Design conflict)
- `@ant-design/cssinjs` — Ant Design's CSS-in-JS runtime (peer dep, auto-installed)

**Storage**: `localStorage` — serialised `stepData` + `currentStepId` keyed per workflow  
**Testing**: Vitest 3 + `@testing-library/react` v16 + `@testing-library/user-event` v14 · Playwright v1.50 (E2E)  
**Target Platform**: Modern evergreen browsers (Chrome 120+, Firefox 124+, Safari 17+) · Web SPA  
**Project Type**: Frontend single-page application (React SPA)  
**Performance Goals**: Step transitions ≤ 200 ms · LCP ≤ 2.5 s · INP ≤ 100 ms · CLS ≤ 0.1  
**Constraints**: No backend; offline-capable (localStorage); bundle < 300 kB gzipped initial chunk  
**Scale/Scope**: Single developer demo app · ~10 built-in step types · supports up to 20-step workflows  

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-checked after Phase 1 design (see bottom).*

| Principle | Gate | Status | Notes |
|-----------|------|--------|-------|
| I — TypeScript & Code Quality | `strict: true`; no `any`; ESLint + Prettier zero warnings | ✅ PASS | tsconfig strict enabled; all types annotated |
| II — Testing Standards | Unit ≥ 80 % line+branch; RTL integration; Playwright E2E | ✅ PASS | Vitest + RTL + Playwright planned |
| III — UX Consistency | Ant Design as design system; WCAG 2.1 AA; responsive | ✅ PASS | Ant Design v5 is the shared component library; axe-core in CI |
| IV — Performance | Memoisation where profiled; code splitting; CWV targets | ✅ PASS | Vite code splitting; React.lazy on WorkflowPage |
| V — Development Standards | Husky + lint-staged; Conventional Commits; latest stable deps | ✅ PASS | React 19, Vite 6, XState v5 — all latest stable |
| VI — Language & Tooling | No `.js` in `src/`; ESLint typescript-eslint + jsx-a11y; CI gates | ✅ PASS | All files `.ts` / `.tsx`; Vite CI pipeline planned |

**Pre-design gate: ALL PASS — proceeding to Phase 0.**

## Project Structure

### Documentation (this feature)

```text
specs/001-config-driven-workflow-builder/
├── plan.md              # This file
├── research.md          # Phase 0 output
├── data-model.md        # Phase 1 output
├── quickstart.md        # Phase 1 output
├── contracts/           # Phase 1 output
│   ├── WorkflowSchema.ts
│   ├── ComponentRegistry.ts
│   ├── WorkflowContextAPI.ts
│   └── StepComponentProps.ts
└── tasks.md             # Phase 2 output (/speckit.tasks — NOT created here)
```

### Source Code (repository root)

```text
src/
├── workflow/                          # Core workflow engine
│   ├── types.ts                       # WorkflowSchema, StepDefinition, TransitionRule, WorkflowState
│   ├── errors.ts                      # WorkflowSchemaError, WorkflowRuntimeError
│   ├── engine/
│   │   ├── validator.ts               # Schema validation: missing fields + DFS cycle detection
│   │   ├── machine.ts                 # XState machine factory: WorkflowSchema → XState MachineConfig
│   │   └── transitions.ts             # Transition evaluation helpers (find first matching rule)
│   ├── registry/
│   │   ├── ComponentRegistry.ts       # Registry class: register / get / has / list
│   │   └── defaultRegistry.ts         # Pre-registers built-in step types (form, info, confirmation, approval)
│   └── context/
│       ├── WorkflowContext.ts          # React Context type + createContext call
│       ├── WorkflowProvider.tsx        # Provider: creates XState actor, wraps context, persists to localStorage
│       └── useWorkflow.ts              # Public hook: reads context, exposes typed API to step components
│
├── components/
│   ├── WorkflowRenderer/
│   │   ├── WorkflowRenderer.tsx        # Reads active step from context, resolves registry, renders component
│   │   └── index.ts
│   ├── WorkflowStepper/
│   │   ├── WorkflowStepper.tsx         # Ant Design <Steps> progress indicator (completed/active/upcoming)
│   │   └── index.ts
│   ├── WorkflowNav/
│   │   ├── WorkflowNav.tsx             # Next / Back navigation buttons (availability from engine state)
│   │   └── index.ts
│   ├── FallbackStep/
│   │   ├── FallbackStep.tsx            # Rendered for unregistered step types; shows type name + error alert
│   │   └── index.ts
│   └── step-types/
│       ├── FormStep/                   # Ant Design Form-based data-collection step
│       ├── InfoStep/                   # Read-only information display step
│       ├── ConfirmationStep/           # Summary review + confirm step (used as terminal step)
│       └── ApprovalStep/              # Approval decision step (demonstrates P4 registry extensibility)
│
├── pages/
│   └── WorkflowPage/
│       ├── WorkflowPage.tsx            # Lazy-loaded page: composes Stepper + Renderer + Nav
│       └── index.ts
│
├── styles/
│   ├── tokens.ts                       # Design tokens (colors, spacing, typography scales)
│   └── global.css                      # @import "tailwindcss"; preflight disabled; global resets
│
├── examples/
│   └── sampleWorkflow.ts              # Demo WorkflowSchema (branching: admin vs user path)
│
└── App.tsx                             # Mounts WorkflowProvider + lazy WorkflowPage

tests/
├── unit/
│   ├── engine/
│   │   ├── validator.test.ts           # Missing fields, cycle detection, valid schema
│   │   ├── machine.test.ts             # Machine factory: correct states/events generated
│   │   └── transitions.test.ts         # Condition evaluation: first match, fallback, no match
│   ├── registry/
│   │   └── ComponentRegistry.test.ts   # Register, get, override, remove, fallback
│   └── components/
│       ├── WorkflowRenderer.test.tsx   # Renders registered + unregistered step types
│       ├── WorkflowStepper.test.tsx    # Correct step states: completed/active/upcoming
│       ├── WorkflowNav.test.tsx        # Next/Back enable/disable rules
│       └── step-types/
│           ├── FormStep.test.tsx
│           ├── InfoStep.test.tsx
│           ├── ConfirmationStep.test.tsx
│           └── ApprovalStep.test.tsx
├── integration/
│   ├── linear-workflow.test.tsx        # 5-step linear flow; state preservation; completion callback
│   └── branching-workflow.test.tsx     # Branching; back-nav invalidation; terminal step
└── e2e/
    ├── linear-workflow.spec.ts         # Playwright: full linear run; localStorage persistence
    └── branching-workflow.spec.ts      # Playwright: branching path; back-edit + re-route

playwright.config.ts
vite.config.ts
vitest.config.ts
tsconfig.json
tsconfig.node.json
.eslintrc.cjs
.prettierrc
.huskyrc / .husky/
.lintstagedrc
```

**Structure Decision**: Single project layout. No backend. `src/workflow/` is the framework-agnostic engine core; `src/components/` contains all React presentational components; `src/pages/` holds lazy-loaded route-level pages. Tests mirror source structure and live under `tests/` at the repo root for clear separation.

## Complexity Tracking

| Scope Extension / Decision | Why Needed | Alternative Rejected Because |
|---|---|---|
| XState v5 replaces raw `useReducer` (spec clarification Q3 said `useReducer`) | XState provides battle-tested cycle detection hooks, state history tracking, and the XState DevTools visualizer — all required for this feature's runtime debugging story | A hand-rolled `useReducer` machine would duplicate XState's transition evaluation logic and lose the DevTools integration; React Context distribution layer is preserved as clarified |
| localStorage persistence (spec Assumption 3 said out-of-scope) | User requirement explicitly added localStorage in the planning prompt; required by FR scope extension | In-memory-only rejected by the user |
| Ant Design 5 + Tailwind CSS v4 coexistence | User requirement; Ant Design for rich UI components; Tailwind for layout utilities | Using only Ant Design would lose utility-class layout flexibility; using only Tailwind would require rebuilding complex UI components (Steps, Form, etc.) from scratch |
