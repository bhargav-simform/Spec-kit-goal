# Config-Driven Workflow Builder

A React + TypeScript application built spec-first. The system has two modes:

| Tab | Purpose |
|-----|---------|
| **Workflow Player** | Runs a typed workflow schema step-by-step |
| **Canvas Editor** | Visual drag-and-drop editor to build new workflow schemas |

---

## Tech Stack

| Concern | Library |
|---------|---------|
| UI framework | React 19 |
| Build tool | Vite 6 |
| Language | TypeScript 5.7 (strict) |
| Component library | Ant Design 5 + Tailwind CSS 4 |
| State machine | XState 5 + `@xstate/react` |
| Visual canvas | React Flow (`@xyflow/react`) |
| Unit / integration tests | Vitest + Testing Library |
| E2E tests | Playwright |
| Linting / formatting | ESLint 9 + Prettier 3 |
| Pre-commit hooks | Husky + lint-staged |

---

## Getting Started

```bash
# Go to working directory
cd workflow-builder

# Install dependencies (uses pnpm)
pnpm install

# Start dev server
pnpm dev

# Type-check only
pnpm type-check

# Lint (zero-warnings enforced)
pnpm lint

# Format source files
pnpm format

# Run unit + integration tests with coverage
pnpm test:run

# Run e2e tests (requires dev server or `pnpm build && pnpm preview`)
pnpm test:e2e
```

---

## Project Structure

```
src/
├── App.tsx                  # Root – mounts Workflow Player & Canvas Editor tabs
├── main.tsx                 # React DOM entry point
│
├── workflow/                # Core workflow engine (schema-driven)
│   ├── types.ts             # WorkflowSchema, StepDefinition, WorkflowState …
│   ├── errors.ts            # WorkflowSchemaError, WorkflowRuntimeError
│   ├── context/             # WorkflowProvider (XState + React Context)
│   ├── engine/
│   │   ├── machine.ts       # XState machine – NEXT / BACK / UPDATE_STEP_DATA events
│   │   ├── transitions.ts   # resolveNextStep – evaluates TransitionRule conditions
│   │   └── validator.ts     # validateSchema – checks schema integrity at startup
│   └── registry/
│       ├── ComponentRegistry.ts   # Map<stepType, StepComponent>
│       └── defaultRegistry.ts     # Registers 'info' | 'form' | 'confirmation' | 'approval'
│
├── canvas/                  # Canvas domain (serialisable, no React)
│   ├── types.ts             # CanvasNode, CanvasEdge, CanvasState, action union …
│   ├── transform.ts         # canvasStateToWorkflowSchema, hasCycle, import/export JSON
│   ├── nodes/               # StepNode – custom React Flow node
│   ├── edges/               # ConditionEdge – custom React Flow edge
│   └── hooks/
│       ├── useCanvasHistory.ts     # Undo/redo with 20-entry history stack
│       └── useCanvasPersistence.ts # LocalStorage persistence
│
├── components/
│   ├── WorkflowRenderer/    # Looks up step type in registry, renders matching component
│   ├── WorkflowStepper/     # Progress indicator (active / completed / upcoming)
│   ├── WorkflowNav/         # Back / Next navigation buttons
│   ├── FallbackStep/        # Rendered for unregistered step types
│   ├── step-types/          # Built-in step components
│   │   ├── InfoStep/
│   │   ├── FormStep/
│   │   ├── ConfirmationStep/
│   │   └── ApprovalStep/
│   ├── CanvasPalette/       # Left sidebar – drag source for new nodes
│   ├── CanvasPropertyPanel/ # Right sidebar – edit selected node metadata
│   │   └── panels/          # InfoPanel, FormPanel, ConfirmationPanel, ApprovalPanel
│   ├── CanvasToolbar/       # Undo/redo, clear, import/export JSON
│   └── SchemaPreview/       # Live JSON preview of the derived WorkflowSchema
│
├── pages/
│   ├── WorkflowPage/        # Workflow Player page (error boundary + WorkflowProvider)
│   └── CanvasPage/          # Canvas Editor page (React Flow + all canvas components)
│
├── examples/
│   └── sampleWorkflow.ts    # 5-step branching onboarding demo schema
│
└── styles/
    ├── tokens.ts            # Ant Design theme token overrides
    └── global.css           # Base Tailwind CSS import
```

```
tests/
├── setup.ts                        # Vitest global setup (jest-dom matchers)
├── unit/                           # Isolated unit tests (components, engine, registry …)
├── integration/                    # Multi-component tests (linear & branching workflows, canvas editor)
└── e2e/                            # Playwright browser tests
```

---

## Key Concepts

### 1 – Workflow Schema

Everything the player renders is derived from a `WorkflowSchema` object. No UI logic is hardcoded.

```ts
const schema: WorkflowSchema = {
  id: 'onboarding-v1',
  initialStep: 'welcome',
  steps: [
    {
      id: 'welcome',
      type: 'info',            // looked up in ComponentRegistry
      label: 'Welcome',
      metadata: { content: 'Hello!' },
      transitions: [{ target: 'account-type' }],
    },
    {
      id: 'account-type',
      type: 'form',
      label: 'Account Type',
      transitions: [
        { target: 'admin-setup', condition: (s) => s['account-type']?.role === 'admin' },
        { target: 'user-setup' },
      ],
    },
  ],
};
```

### 2 – Component Registry

Step types are registered at startup. `WorkflowRenderer` resolves the correct component at render time.

```ts
const registry = createDefaultRegistry(); // registers info, form, confirmation, approval
registry.register('custom', MyCustomStep); // extend with your own types
```

### 3 – Workflow Engine (XState)

`WorkflowProvider` wraps `useMachine(workflowMachine)` and exposes the current step, step data, and navigation actions via React Context. Events: `NEXT`, `BACK`, `UPDATE_STEP_DATA`.

`validateSchema()` runs synchronously during provider initialisation and throws a typed `WorkflowSchemaError` on invalid schemas (caught by `WorkflowErrorBoundary`).

### 4 – Canvas Editor

Built on React Flow. The visual canvas stores `CanvasNode[]` and `CanvasEdge[]` as immutable domain objects. `canvasStateToWorkflowSchema()` in `canvas/transform.ts` derives a `WorkflowSchema` from the current graph for use in the live schema preview or export.

Actions flow through `useCanvasHistory` (pure reducer + undo/redo stack) and are persisted to LocalStorage via `useCanvasPersistence`.

---

## Adding a Custom Step Type

1. Create a component that satisfies `StepComponentProps` (`src/workflow/types.ts`).
2. Register it: `registry.register('my-type', MyStepComponent)`.
3. Add a step with `type: 'my-type'` to your schema.

Unregistered types render `FallbackStep` as a safe default.

---

## Testing

```bash
pnpm test:run          # unit + integration with V8 coverage
pnpm test:e2e          # Playwright e2e
```

Coverage for all critical workflow logic is required; the threshold is enforced by Vitest. Tests are isolated, deterministic, and use Testing Library best practices (query by accessible role/label, not test IDs).

---

## Pre-commit Hooks

Husky + lint-staged run on every commit:

1. `eslint --max-warnings 0 --fix` on staged `*.ts` / `*.tsx` files
2. `prettier --write` on staged files

Commits that introduce lint errors or type errors are blocked automatically.

---

## Spec-Driven Development – Background

This project was built using a structured, prompt-driven specification workflow (SpecKit). The prompts below were used to produce the specs, architecture plan, and task breakdown before any code was written.

---

### Phase 1 – Config-Driven Workflow Builder

**Engineering Principles** (`speckit.constitution.prompt.md`)

> Create a set of engineering principles and standards for a frontend codebase with a strong focus on:
>
> 1. **Code Quality** – Enforce strict TypeScript (no `any` unless justified). Follow ESLint + Prettier conventions. Maintain clean, modular code with separation of concerns. Encourage reusable components and DRY. Use meaningful naming.
> 2. **Testing Standards** – Unit test all critical logic and components. Promote integration and E2E testing. Maintain a minimum coverage threshold. Tests must be deterministic, isolated, and readable.
> 3. **UX Consistency** – Follow a unified design system. Ensure consistent accessibility and responsiveness. Maintain predictable state and UI patterns. Optimise usability.
> 4. **Performance** – Avoid unnecessary re-renders; use memoisation where needed. Implement code-splitting and lazy loading. Efficient API handling and minimal network overhead.
> 5. **Development Standards** – Latest stable React and libraries. Strict TypeScript, ESLint, Prettier. Pre-commit hooks enforced. Clean Git commits, meaningful messages, PR reviews.
> 6. **Language & Tooling** – Entire codebase in TypeScript. No JavaScript files unless explicitly justified.

---

**Specification** (`speckit.specify.prompt.md`)

> Build a Config-Driven Workflow Builder using the latest React and strictly TypeScript, where the entire UI and behaviour are derived from a strongly typed workflow schema. The system must render workflow steps dynamically, manage transitions between steps based on configuration, and visually represent the workflow using a stepper or flow diagram.
>
> - Define a typed workflow schema with steps, types, and transitions
> - Implement dynamic rendering using a component registry pattern
> - Build a workflow engine to handle step transitions and state management
> - Ensure UI updates are fully driven by schema (no hardcoded logic)
> - Provide clear visual feedback for active, completed, and available steps

---

**Plan** (`speckit.plan.prompt.md`)

> Build a Config-Driven Workflow Builder using React (latest) + Vite + strict TypeScript.
>
> - Use Ant Design + Tailwind CSS for UI
> - Manage workflow logic using XState
> - Use React Context for state management
> - Store data in LocalStorage (simulate backend)
>
> Requirements: Render workflow dynamically from a typed schema. Handle step transitions via configuration (no hardcoded logic). Follow modular architecture with reusable components.
>
> Standards: Strict TypeScript (no `any`). Enforce ESLint, Prettier, and pre-commit rules. Optimise performance and maintain clean, scalable code.

---

**Tasks** (`speckit.tasks.prompt.md`)

> Create actionable tasks. Start the implementation in phases.

---

### Phase 2 – Visual Workflow Canvas

**Specification** (`speckit.specify.prompt.md`)

> As the workflow is already built, I need functionality where I can use arrows and boxes to create a workflow.

---

**Plan** (`speckit.plan.prompt.md`)

> Create plan. Break the plan into tasks. Start the implementation in phases.

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend updating the configuration to enable type-aware lint rules:

```js
export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...

      // Remove tseslint.configs.recommended and replace with this
      tseslint.configs.recommendedTypeChecked,
      // Alternatively, use this for stricter rules
      tseslint.configs.strictTypeChecked,
      // Optionally, add this for stylistic rules
      tseslint.configs.stylisticTypeChecked,

      // Other configs...
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])
```

You can also install [eslint-plugin-react-x](https://github.com/Rel1cx/eslint-react/tree/main/packages/plugins/eslint-plugin-react-x) and [eslint-plugin-react-dom](https://github.com/Rel1cx/eslint-react/tree/main/packages/plugins/eslint-plugin-react-dom) for React-specific lint rules:

```js
// eslint.config.js
import reactX from 'eslint-plugin-react-x'
import reactDom from 'eslint-plugin-react-dom'

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...
      // Enable lint rules for React
      reactX.configs['recommended-typescript'],
      // Enable lint rules for React DOM
      reactDom.configs.recommended,
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])
```
