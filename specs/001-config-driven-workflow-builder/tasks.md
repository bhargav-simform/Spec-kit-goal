---
description: "Task list for Config-Driven Workflow Builder"
---

# Tasks: Config-Driven Workflow Builder

**Input**: Design documents from `/specs/001-config-driven-workflow-builder/`  
**Prerequisites**: plan.md ✅ · spec.md ✅ · research.md ✅ · data-model.md ✅ · contracts/ ✅ · quickstart.md ✅

**Branch**: `001-config-driven-workflow-builder`  
**Stack**: React 19 · Vite 6 · TypeScript 5.7 · XState v5 · Ant Design 5 · Tailwind CSS v4

## Format: `[ID] [P?] [Story?] Description`

- **[P]**: Can run in parallel (different files, no pending dependencies)
- **[Story]**: Which user story this task belongs to (`[US1]`–`[US4]`)
- Exact file paths are included in every task description

---

## Phase 1: Setup (Project Initialization)

**Purpose**: Bootstrap the Vite project, install all dependencies, and configure every
dev-tooling file. All tasks after T001 are parallelizable once the project exists.

- [X] T001 Initialize Vite + React + TypeScript project via `pnpm create vite@latest . --template react-ts` and create the full source directory skeleton: `src/workflow/`, `src/components/`, `src/pages/`, `src/styles/`, `src/examples/`, `tests/unit/`, `tests/integration/`, `tests/e2e/`
- [X] T002 [P] Add all production and dev dependencies to `package.json`, install with `pnpm install`, and configure `package.json` scripts: `dev`, `build`, `preview`, `type-check`, `lint`, `format:check`, `format`, `test`, `test:run`, `test:e2e` (see `quickstart.md` §11)
- [X] T003 [P] Configure `tsconfig.json` and `tsconfig.node.json` with `strict: true`, `noImplicitAny: true`, `noUnusedLocals: true`, `noUnusedParameters: true`, path aliases `@workflow/*` and `@components/*` (see `quickstart.md` §3)
- [X] T004 [P] Configure `vite.config.ts` with `@vitejs/plugin-react`, path alias resolution matching `tsconfig.json`, and `build.rollupOptions.output.manualChunks` splitting `vendor` / `xstate` / `antd` chunks (see `quickstart.md` §4)
- [X] T005 [P] Configure ESLint in `.eslintrc.cjs` with `@typescript-eslint/recommended`, `eslint-plugin-react-hooks` (`rules-of-hooks`, `exhaustive-deps`), `eslint-plugin-jsx-a11y/recommended`; configure `.prettierrc` with project formatting rules
- [X] T006 [P] Configure Vitest in `vitest.config.ts` with `environment: 'jsdom'`, `globals: true`, `setupFiles: ['./tests/setup.ts']`, `coverage.provider: 'v8'`, thresholds `lines: 80, branches: 80`; create `tests/setup.ts` with `@testing-library/jest-dom` import
- [X] T007 [P] Configure Playwright in `playwright.config.ts` with `baseURL: 'http://localhost:4173'`, Chromium + Firefox projects, `webServer` pointing to `pnpm run build && pnpm run preview` (see `quickstart.md` §7)
- [X] T008 [P] Configure Husky + lint-staged: `pnpm exec husky init`, create `.husky/pre-commit` running `npx lint-staged`, create `.lintstagedrc` running ESLint fix + Prettier write on `*.{ts,tsx}` staged files (see `quickstart.md` §8)

**Checkpoint**: `pnpm run type-check`, `pnpm run lint`, and `pnpm run format:check` all pass on the empty project skeleton.

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core engine types, error classes, schema validator, XState machine factory,
transition resolver, component registry class, and React Context definition. Every user
story implementation depends on these being complete and tested.

**⚠️ CRITICAL**: No user story implementation can begin until this phase is complete.

- [X] T009 Create `src/workflow/types.ts` — define and export all core interfaces: `WorkflowSchema`, `StepDefinition`, `TransitionRule`, `WorkflowState`, `StepDataMap`, `WorkflowMachineContext`, `WorkflowContextValue`, `StepComponentProps`, `StepComponent`, `StepTypeIdentifier`, `PersistedWorkflowState` (reference: `contracts/WorkflowSchema.ts`, `contracts/ComponentRegistry.ts`, `contracts/WorkflowContextAPI.ts`, `data-model.md`)
- [X] T010 [P] Create `src/workflow/errors.ts` — implement `WorkflowSchemaError` class (codes: `MISSING_FIELD`, `DUPLICATE_STEP_ID`, `INVALID_TARGET`, `MISSING_TERMINAL_STEP`, `CIRCULAR_TRANSITION`) and `WorkflowRuntimeError` class with `stepId` and `workflowId` properties (reference: `contracts/WorkflowSchema.ts` validation section, `contracts/WorkflowContextAPI.ts`)
- [X] T011 Implement `src/workflow/engine/validator.ts` — export `validateSchema(schema: WorkflowSchema): void`; implement all 7 validation rules: non-empty id, non-empty steps array, no duplicate step IDs, initialStep references valid step, all TransitionRule targets reference valid steps, at least one terminal step, DFS white-grey-black cycle detection; throw `WorkflowSchemaError` with appropriate code and detail on first violation (reference: `data-model.md` §Validation rules, `research.md` R-004)
- [X] T012 [P] Implement `src/workflow/engine/transitions.ts` — export `resolveNextStep(schema: WorkflowSchema, currentStepId: string, stepData: StepDataMap): string | null`; iterate `transitions` in declaration order, call `rule.condition(stepData)` wrapped in try/catch (exception = false), return first matching target or null if none match (reference: `data-model.md` §TransitionRule, `research.md` R-001)
- [X] T013 Implement `src/workflow/engine/machine.ts` — export `buildWorkflowMachine()` using XState v5 `setup({ types, guards, actions }).createMachine()`; define `WorkflowMachineContext` context shape, `WorkflowEvent` union (`NEXT` | `BACK` | `UPDATE_STEP_DATA` | `COMPLETE`), guards `canAdvance` / `canGoBack`, actions `saveAndAdvance` / `goBack` / `updateStepData`; implement `clearForwardState(stepData, history, newCurrentId)` helper for back-nav invalidation (reference: `research.md` R-001, R-006, `data-model.md` §State Transitions)
- [X] T014 [P] Implement `src/workflow/registry/ComponentRegistry.ts` — export `ComponentRegistry` class implementing `IComponentRegistry` interface: `register()`, `get()`, `has()`, `unregister()`, `list()` backed by an internal `Map<string, StepComponent>`; export `createDefaultRegistry()` factory stub (pre-registration happens in Phase 3) (reference: `contracts/ComponentRegistry.ts`)
- [X] T015 Create `src/workflow/context/WorkflowContext.ts` — define `WorkflowContextReactContext` using `createContext<WorkflowContextValue | null>(null)`; export the context object (reference: `contracts/WorkflowContextAPI.ts`, `research.md` R-003)
- [X] T016 Implement `src/workflow/context/useWorkflow.ts` — export `useWorkflow(): WorkflowContextValue` hook; read from `WorkflowContext`; throw descriptive error if called outside `WorkflowProvider`; return full `WorkflowContextValue` shape including `schema`, `registry`, `currentStepId`, `currentStep`, `workflowState`, `history`, `canAdvance`, `canGoBack`, `updateStepData`, `advance`, `goBack` (reference: `contracts/WorkflowContextAPI.ts`)

**Checkpoint**: Foundation complete — all types, errors, validator, machine, registry, and context shape are defined. User story implementation begins.

---

## Phase 3: User Story 1 — Schema-Driven Step Rendering (Priority: P1) 🎯 MVP

**Goal**: A developer provides a `WorkflowSchema`; the system renders each step's registered component with zero hardcoded step logic. Unregistered step types render `FallbackStep`. Navigation is available but full transition logic comes in US2.

**Independent Test**: Define a 3-step schema (`info`, `form`, `form` types). Mount `WorkflowProvider` + `WorkflowRenderer`. Assert each step renders its registered component. Change one step's type to an unregistered string; assert `FallbackStep` renders without crashing.

### Implementation for User Story 1

- [X] T017 [US1] Implement `src/workflow/context/WorkflowProvider.tsx` — mount `useMachine(buildWorkflowMachine(), { input: { schema, persistenceKey } })`, call `validateSchema(schema)` synchronously before any rendering (throw `WorkflowSchemaError` if invalid), place `WorkflowContextValue` in `WorkflowContext.Provider`; include `onComplete` callback wired to XState `status === 'done'` effect; include console.warn when terminal step reached without `onComplete` prop; defer localStorage persistence to Phase 7 (T045) (reference: `research.md` R-003, `contracts/WorkflowContextAPI.ts`)
- [X] T018 [P] [US1] Implement `src/components/FallbackStep/FallbackStep.tsx` — render Ant Design `Alert` with `type="error"`, display the unregistered type name (`definition.type`) and a human-readable message; export `index.ts` barrel (reference: `contracts/ComponentRegistry.ts` §StepComponentProps, `spec.md` FR-008)
- [X] T019 [P] [US1] Implement `src/components/step-types/InfoStep/InfoStep.tsx` satisfying `StepComponentProps`; render `definition.label` as `Typography.Title`, `definition.description` as subtitle, `definition.metadata.content` as `Typography.Paragraph`; if `metadata.resultStatus` present wrap in Ant Design `Result` component; calls `onDataChange({})` on mount (info steps produce no data); export `index.ts` barrel (reference: `contracts/StepComponentProps.ts` §InfoStepMetadata)
- [X] T020 [P] [US1] Implement `src/components/step-types/FormStep/FormStep.tsx` satisfying `StepComponentProps`; render Ant Design `Form` with fields driven by `definition.metadata.fields: FormFieldDefinition[]`; support field types `text`, `email`, `number`, `select`, `textarea`, `radio`, `checkbox`; call `onDataChange(formValues)` on every `Form` `onValuesChange`; pre-populate from `workflowState[definition.id]` if present; export `index.ts` barrel (reference: `contracts/StepComponentProps.ts` §FormStepMetadata, §FormFieldDefinition)
- [X] T021 [US1] Implement `src/components/WorkflowRenderer/WorkflowRenderer.tsx` — call `useWorkflow()` to get `currentStep`, `registry`, `workflowState`; call `registry.get(currentStep.type)` to resolve component; render `FallbackStep` if `undefined`; pass `{ definition: currentStep, workflowState, onDataChange: updateStepData }` as props; wrap in `React.memo`; export `index.ts` barrel (reference: `contracts/ComponentRegistry.ts`, spec FR-003, FR-008)
- [X] T022 [US1] Implement `src/workflow/registry/defaultRegistry.ts` — export `createDefaultRegistry()` that creates a `ComponentRegistry` and registers `'info' → InfoStep`, `'form' → FormStep`, `'fallback' → FallbackStep` (ConfirmationStep and ApprovalStep registered in US4 Phase 6) (reference: `contracts/ComponentRegistry.ts`)
- [X] T023 [P] [US1] Create `src/examples/sampleWorkflow.ts` — define a 3-step MVP demo schema (`id: 'demo-v1'`): step 1 `info` (welcome screen), step 2 `form` (single text field), step 3 `form` (second field); single unconditional transition chain; no branching yet (branching schema added in US4 T044) (reference: `quickstart.md` §9)

### Tests for User Story 1

- [X] T024 [P] [US1] Unit test `tests/unit/engine/validator.test.ts` — test: valid schema passes; missing `id` throws `MISSING_FIELD`; missing `steps` throws `MISSING_FIELD`; duplicate step IDs throw `DUPLICATE_STEP_ID`; invalid `initialStep` throws `MISSING_FIELD`; invalid `TransitionRule.target` throws `INVALID_TARGET`; no terminal step throws `MISSING_TERMINAL_STEP`; `A→B→A` cycle throws `CIRCULAR_TRANSITION`; `A→B→C→A` deep cycle throws `CIRCULAR_TRANSITION`
- [X] T025 [P] [US1] Unit test `tests/unit/registry/ComponentRegistry.test.ts` — test: `register` stores component; `get` returns it; `has` returns true; duplicate `register` overwrites; `unregister` returns true and removes; `get` after unregister returns `undefined`; `list` returns registered keys in insertion order
- [X] T026 [P] [US1] Unit test `tests/unit/components/WorkflowRenderer.test.tsx` — render `WorkflowProvider` + `WorkflowRenderer` with 3-step schema; assert registered type renders mapped component; assert unregistered type renders `FallbackStep` with type name visible; assert no crash on unregistered type
- [X] T027 [P] [US1] Unit test `tests/unit/components/step-types/InfoStep.test.tsx` — assert `content` is rendered; assert `resultStatus` wraps in Ant Design Result; assert `onDataChange` called with `{}` on mount
- [X] T028 [P] [US1] Unit test `tests/unit/components/step-types/FormStep.test.tsx` — assert all `fieldType` variants render; assert `onDataChange` called on value change; assert pre-population from `workflowState`; assert required validation visible when field empty

**Checkpoint**: US1 fully functional and independently testable — schema → registry → component rendering works; FallbackStep renders safely for unknown types.

---

## Phase 4: User Story 2 — Condition-Based Step Transitions (Priority: P2)

**Goal**: The workflow engine evaluates `TransitionRule` predicates to determine the next step on NEXT, navigates back on BACK with forward-state invalidation, and shows a non-technical error when no transition matches.

**Independent Test**: Define a branching schema (step 1 → step 2A if `state['s1'].role === 'admin'`, else step 2B). Exercise both paths; verify each routes correctly. Navigate back from step 2A, change `role` to `'user'`, advance — verify the engine routes to step 2B and step 2A's state is cleared.

### Implementation for User Story 2

- [X] T029 [US2] Implement `src/components/WorkflowNav/WorkflowNav.tsx` — call `useWorkflow()` for `canAdvance`, `canGoBack`, `advance`, `goBack`; render Ant Design `Button` pair; "Back" disabled/hidden when `!canGoBack`; "Next" disabled when `!canAdvance`; on terminal step render "Finish" label instead; wrap in `React.memo`; keyboard-accessible (`type="button"`, ARIA labels); export `index.ts` barrel (reference: `contracts/WorkflowContextAPI.ts` §WorkflowContextValue, spec FR-005)
- [X] T030 [US2] Add back-navigation forward-state invalidation to `src/workflow/engine/machine.ts` — verify `goBack` XState action calls `clearForwardState(stepData, history, prevStepId)` before updating `currentStepId`; verify `UPDATE_STEP_DATA` dispatched after going back clears forward state in context; add `COMPLETE` event triggered when engine detects `currentStep.terminal === true` after `saveAndAdvance` (reference: `research.md` R-006)
- [X] T031 [US2] Add `WorkflowRuntimeError` handling to `src/workflow/context/WorkflowProvider.tsx` — catch the case where `resolveNextStep` returns `null` (no matching rule); display Ant Design `message.error()` with a non-technical message ("No next step found — please review your answers"); keep engine on the current step; do not throw (reference: `contracts/WorkflowContextAPI.ts` §WorkflowRuntimeError, spec FR-004 / US2 scenario 4)

### Tests for User Story 2

- [X] T032 [P] [US2] Unit test `tests/unit/engine/machine.test.ts` — assert `buildWorkflowMachine()` creates correct XState machine; assert `NEXT` guard `canAdvance` passes when valid transition exists; assert `BACK` guard `canGoBack` true when history non-empty; assert `goBack` action calls `clearForwardState`; assert `COMPLETE` event fired when terminal step processed
- [X] T033 [P] [US2] Unit test `tests/unit/engine/transitions.test.ts` — test: first matching condition used; unconditional rule used when no condition; last unconditional rule acts as fallback; condition throwing exception treated as false; returns null when no rules match
- [X] T034 [P] [US2] Unit test `tests/unit/components/WorkflowNav.test.tsx` — assert "Back" hidden on first step (`!canGoBack`); assert "Next" disabled when `!canAdvance`; assert "Finish" label on terminal step; assert `advance()` called on Next click; assert `goBack()` called on Back click; assert keyboard focus/ARIA accessible
- [X] T035 [US2] Integration test `tests/integration/linear-workflow.test.tsx` — render full `WorkflowProvider` + `WorkflowRenderer` + `WorkflowNav` with 5-step linear schema; simulate user filling each FormStep and clicking Next; assert progression through all 5 steps; assert `onComplete` called with full `WorkflowState` on terminal step; assert Back restores previous step's form values (reference: spec US2 AS1, AS3, FR-007)
- [X] T036 [US2] Integration test `tests/integration/branching-workflow.test.tsx` — render branching schema (admin vs user path); exercise admin path end-to-end; exercise user path end-to-end; navigate back from branch point and change selection; assert re-routing to opposite branch; assert stale branch state cleared from `workflowState` (reference: spec US2 AS2, AS5, FR-013)

**Checkpoint**: US2 fully functional — transitions evaluated from schema, branching works, back-nav invalidation verified, no-match error displayed gracefully.

---

## Phase 5: User Story 3 — Visual Progress Representation (Priority: P3)

**Goal**: An Ant Design `Steps` stepper rendered from the schema shows completed / active / upcoming steps. Updates automatically on every transition without manual wiring.

**Independent Test**: Load the 5-step demo schema. Progress through 3 steps. Assert the stepper shows 2 steps as `finish`, 1 as `process`, and 1 as `wait`. Advance once more; assert counts shift correctly.

### Implementation for User Story 3

- [X] T037 [US3] Implement `src/components/WorkflowStepper/WorkflowStepper.tsx` — call `useWorkflow()` for `schema.steps`, `history`, `currentStepId`; map `schema.steps` to Ant Design `Steps` items; derive status per step: `finish` if step id is in `history`, `process` if `id === currentStepId`, `wait` otherwise; render responsive (scrollable on small screens with `direction="horizontal"` and `size="small"`); meets WCAG 2.1 AA (labels, sufficient contrast); export `index.ts` barrel (reference: spec US3, FR-006, `data-model.md` §WorkflowContextValue)
- [X] T038 [US3] Assemble `src/pages/WorkflowPage/WorkflowPage.tsx` as a lazy-loadable default export — compose `WorkflowStepper` (top), `WorkflowRenderer` (middle, `flex-1`), `WorkflowNav` (bottom right) inside a Tailwind-styled container (`mx-auto max-w-3xl px-4 py-8`); wrap with `WorkflowProvider` using the `sampleWorkflow` demo schema, `createDefaultRegistry()`, `persistenceKey="demo-v1"`, and a stub `onComplete` console log; export `index.ts` barrel (reference: `quickstart.md` §10)

### Tests for User Story 3

- [X] T039 [P] [US3] Unit test `tests/unit/components/WorkflowStepper.test.tsx` — render `WorkflowStepper` inside mock `WorkflowContext.Provider` with known state; assert all schema steps appear; assert completed steps have `finish` status; assert active step has `process` status; assert future steps have `wait` status; assert accessibility: `role="list"` or Ant Design Steps ARIA roles present

**Checkpoint**: US3 fully functional — full workflow page composed, visual stepper reflects progress live, all 3 user stories work end-to-end in the browser with the demo schema.

---

## Phase 6: User Story 4 — Component Registry Management (Priority: P4)

**Goal**: Developers register new step types (`"confirmation"`, `"approval"`) by calling `registry.register()` — zero changes to engine or orchestration code. The extensibility model is demonstrated with 4 step types in the default registry and a branching demo workflow that uses all of them.

**Independent Test**: Call `registry.register('approval', ApprovalStep)` on `createDefaultRegistry()`. Define a schema step with `type: 'approval'`. Mount `WorkflowProvider` + `WorkflowRenderer`. Assert `ApprovalStep` renders without touching `WorkflowProvider` or `WorkflowRenderer` source files.

### Implementation for User Story 4

- [X] T040 [P] [US4] Implement `src/components/step-types/ConfirmationStep/ConfirmationStep.tsx` — render Ant Design `Descriptions` grouped by `definition.metadata.sections`; for each section, look up `workflowState[field.stepId][field.fieldKey]`; render `definition.metadata.confirmLabel ?? 'Confirm'` Ant Design `Button type="primary"` that calls `advance()` via `useWorkflow()` (terminal step, no nav bar needed); export `index.ts` barrel (reference: `contracts/StepComponentProps.ts` §ConfirmationStepMetadata)
- [X] T041 [P] [US4] Implement `src/components/step-types/ApprovalStep/ApprovalStep.tsx` — render `definition.metadata.question` as `Typography.Title`; render Ant Design `Radio.Group` with Approve / Reject options; optionally render `Input.TextArea` when `metadata.showComment: true`; call `onDataChange({ approved: boolean, comment?: string })` on every change; export `index.ts` barrel (reference: `contracts/StepComponentProps.ts` §ApprovalStepMetadata, §ApprovalStepOutput)
- [X] T042 [US4] Update `src/workflow/registry/defaultRegistry.ts` — extend `createDefaultRegistry()` to also register `'confirmation' → ConfirmationStep` and `'approval' → ApprovalStep` (depends T040, T041)
- [X] T043 [US4] Update `src/examples/sampleWorkflow.ts` — replace the 3-step MVP schema with a full 5-step branching demo (`id: 'onboarding-v1'`): `info` welcome → `form` role selection → conditional branch (`admin-setup` form if role=admin, else `user-setup` form) → `confirmation` terminal step; demonstrate all 4 registered step types; use `persistenceKey: 'onboarding-v1'` (reference: `quickstart.md` §9)

### Tests for User Story 4

- [X] T044 [P] [US4] Unit test `tests/unit/components/step-types/ConfirmationStep.test.tsx` — assert all `sections` render with correct labels and values from mock `workflowState`; assert missing `workflowState` keys render gracefully (empty/dash, no crash); assert `advance()` called when Confirm button clicked
- [X] T045 [P] [US4] Unit test `tests/unit/components/step-types/ApprovalStep.test.tsx` — assert `question` text rendered; assert Approve/Reject radio options present; assert `onDataChange` called with `{ approved: true }` on Approve; assert `onDataChange` called with `{ approved: false }` on Reject; assert comment field shown/hidden based on `metadata.showComment`

**Checkpoint**: US4 fully functional — all 4 step types registered via registry API, developer can add a 5th type without any engine changes, branching demo workflow uses all step types.

---

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose**: localStorage persistence, App.tsx wiring, E2E test coverage, CI pipeline,
bundle size gate, and final accessibility audit.

- [X] T046 Implement localStorage persistence in `src/workflow/context/WorkflowProvider.tsx` — add `useEffect` to serialise `{ schemaId: schema.id, currentStepId, stepData, history, savedAt }` to `localStorage.setItem(\`workflow:${persistenceKey}\`, JSON.stringify(...))` after every `snapshot.context` change; implement `loadSavedContext(persistenceKey, schema)` helper that reads, validates `schemaId` match, and returns partial context or `{}` on mismatch; pass hydrated context as `useMachine` input override on mount (reference: `research.md` R-005, `data-model.md` §localStorage Schema)
- [X] T047 Implement `src/App.tsx` — wrap with Ant Design `StyleProvider hashPriority="high"` + `ConfigProvider theme={antdTheme}`; lazy-load `WorkflowPage` via `React.lazy`; wrap in `Suspense` with a centered spinner fallback; import `src/styles/global.css` (reference: `research.md` R-002, `quickstart.md` §5)
- [X] T048 [P] Create `src/styles/tokens.ts` — export Ant Design `ThemeConfig` token object with project design tokens (primary color, border radius, font size base, spacing unit); export global CSS custom properties mapping; keep values aligned with Tailwind config (reference: `quickstart.md` §5, constitution §Design System)
- [X] T049 E2E test `tests/e2e/linear-workflow.spec.ts` (Playwright) — start from `http://localhost:4173`; walk a 5-step linear workflow filling each form step; assert stepper updates after each step; assert `onComplete` fires (check localStorage key cleared or page state); reload and assert localStorage restores to the last visited step (reference: spec SC-002, SC-005)
- [X] T050 E2E test `tests/e2e/branching-workflow.spec.ts` (Playwright) — exercise admin branch end-to-end; assert `ConfirmationStep` shows admin-specific data; reload from localStorage; go back to role step, change to user, advance; assert user branch is taken and admin state removed (reference: spec US2 AS5, FR-013)
- [X] T051 [P] Create `.github/workflows/ci.yml` — 5-gate pipeline: `pnpm run type-check` (zero errors), `pnpm run lint` (zero warnings), `pnpm run format:check` (no drift), `pnpm run test:run` (≥ 80% coverage), `pnpm run build` (bundle succeeds); pin Node 22, use `pnpm/action-setup` (reference: `quickstart.md` §CI, constitution §Quality Gate 2)
- [X] T052 [P] Add `ErrorBoundary` wrapper in `src/pages/WorkflowPage/WorkflowPage.tsx` to catch `WorkflowSchemaError` thrown by `WorkflowProvider` at mount time; render a clear developer-facing error message with the `WorkflowSchemaError.code` and `detail` (reference: `contracts/WorkflowContextAPI.ts`, spec FR-012, US1 AS2)
- [X] T053 [P] Add `CONTRIBUTING.md` at repo root — document: the JS exception register (none currently), branch naming convention, Conventional Commits format, quality gate sign-off process, constitution excerpt reference (reference: constitution §VI — Language & Tooling)

---

## Dependencies (Story Completion Order)

```
Phase 1 (Setup)
    └── Phase 2 (Foundational: types + errors + validator + machine + registry + context)
            └── Phase 3 (US1: rendering pipeline)        ← MVP — independently testable
                    └── Phase 4 (US2: transitions + nav)  ← independently testable
                            └── Phase 5 (US3: stepper + page assembly)
                                    └── Phase 6 (US4: confirmation + approval + registry extensibility)
                                                └── Phase 7 (Polish: persistence + E2E + CI)
```

**US1 ↔ US2 boundary**: US1 completes when `WorkflowRenderer` resolves schema types to components. US2 begins when `WorkflowNav` + transition evaluation are added on top.

**US3 dependency**: Requires US1 (renderer) + US2 (canAdvance/canGoBack) but `WorkflowStepper` only reads `schema.steps` + `history` from context — it can be implemented in parallel with US2 once foundational context is available.

**US4 independence**: `ConfirmationStep` and `ApprovalStep` are pure `StepComponentProps` consumers — they can be implemented in parallel with any Phase 4 task.

---

## Parallel Execution Opportunities (per User Story)

### US1 (after T016 WorkflowProvider is done)
Parallelizable within US1: T018 (FallbackStep), T019 (InfoStep), T020 (FormStep) — all independent components.  
Tests T024–T028 are all parallelizable after their respective implementations.

### US2 (after T017 WorkflowProvider + T021 WorkflowRenderer)
Parallelizable within US2: T029 (WorkflowNav), T030 (machine back-nav), T031 (runtime error handling).  
Tests T032–T034 are parallelizable. T035 + T036 (integration tests) can run in parallel.

### US4 (after T022 defaultRegistry update path is clear)
T040 (ConfirmationStep) + T041 (ApprovalStep) fully parallelizable.  
Tests T044 + T045 parallelizable.

### Polish
T047 (App.tsx) + T048 (tokens.ts) + T051 (CI) + T052 (ErrorBoundary) + T053 (CONTRIBUTING.md) all parallelizable.  
T049 + T050 (E2E) parallelizable with each other (different spec files).

---

## Implementation Strategy

**MVP scope** — deliver US1 alone:
- Complete Phase 1 + Phase 2 + Phase 3 (T001–T028).
- Result: a working schema-to-UI rendering pipeline with form and info steps, FallbackStep safety net, and the component registry. Demonstrates the core value proposition with zero hardcoded step logic.

**Full feature delivery order**:
1. Phase 1–2 (unblock everything)
2. Phase 3 US1 (MVP, ship-worthy)
3. Phase 4 US2 (add transitions — makes it a real workflow)
4. Phase 5 US3 (add visual progress — full UX)
5. Phase 6 US4 (add completion step + approval + extensibility demo)
6. Phase 7 Polish (persistence, E2E, CI — production-ready)

---

## Summary

| Phase | Tasks | Parallelizable | Story |
|-------|-------|---------------|-------|
| Phase 1 — Setup | T001–T008 | T002–T008 | — |
| Phase 2 — Foundational | T009–T016 | T010, T012, T014, T015 | — |
| Phase 3 — US1 | T017–T028 | T018–T020, T023–T028 | US1 |
| Phase 4 — US2 | T029–T036 | T029–T031, T032–T034, T035–T036 | US2 |
| Phase 5 — US3 | T037–T039 | T039 | US3 |
| Phase 6 — US4 | T040–T045 | T040–T041, T044–T045 | US4 |
| Phase 7 — Polish | T046–T053 | T047–T048, T051–T053 | — |

**Total tasks**: 53  
**Tasks per user story**: US1 = 12 · US2 = 8 · US3 = 3 · US4 = 6  
**Parallel opportunities identified**: 34 of 53 tasks have `[P]` marker  
**Suggested MVP scope**: Phases 1–3 (T001–T028, 28 tasks)
