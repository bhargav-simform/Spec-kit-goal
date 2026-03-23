# Research: Config-Driven Workflow Builder

**Phase**: 0 — Unknowns resolved  
**Date**: 2026-03-23  
**Input**: Technical Context unknowns from plan.md

---

## R-001: Dynamic XState v5 Machine from Runtime Schema

**Decision**: Build a machine factory function `buildWorkflowMachine(schema: WorkflowSchema)` that transforms the schema into an XState v5 `MachineConfig` at runtime, then calls `createMachine` with that config.

**Rationale**: XState v5 accepts a `MachineConfig` object at runtime — the machine does not need to be statically declared at compile time. The entire workflow is modelled as a single "active" state with a `currentStepId` context value; transitions are evaluated by guards that run the predicate functions from the schema's `TransitionRule` objects. This gives the system XState's full runtime power (actor model, snapshot/restore, DevTools) while maintaining a config-driven architecture.

**Pattern**:
```typescript
// Conceptual shape — actual types come from data-model.md
const workflowMachine = setup({
  types: {} as {
    context: WorkflowMachineContext;
    input: { schema: WorkflowSchema; persistenceKey?: string };
    events: WorkflowEvent;
  },
  guards: {
    canAdvance: ({ context }) =>
      resolveNextStep(context.schema, context.currentStepId, context.stepData) !== null,
    canGoBack: ({ context }) => context.history.length > 0,
  },
  actions: {
    saveAndAdvance: assign(({ context }) => {
      const next = resolveNextStep(context.schema, context.currentStepId, context.stepData)!;
      return { currentStepId: next, history: [...context.history, context.currentStepId] };
    }),
    goBack: assign(({ context }) => {
      const prev = context.history.at(-1)!;
      return {
        currentStepId: prev,
        history: context.history.slice(0, -1),
        stepData: clearForwardState(context.stepData, context.history, prev),
      };
    }),
    updateStepData: assign(({ context, event }) =>
      event.type === 'UPDATE_STEP_DATA'
        ? { stepData: { ...context.stepData, [context.currentStepId]: event.data } }
        : {}
    ),
  },
}).createMachine({
  id: 'workflow',
  context: ({ input }) => ({
    schema: input.schema,
    currentStepId: input.schema.initialStep,
    stepData: {},
    history: [],
  }),
  initial: 'active',
  states: {
    active: {
      on: {
        NEXT: { guard: 'canAdvance', actions: ['updateStepData', 'saveAndAdvance'] },
        BACK: { guard: 'canGoBack', actions: ['goBack'] },
        UPDATE_STEP_DATA: { actions: ['updateStepData'] },
        COMPLETE: { target: 'complete' },
      },
    },
    complete: { type: 'final' },
  },
});
```

**Alternatives considered**:
- Static XState machine with hardcoded states: rejected — contradicts the schema-driven requirement.
- Hand-rolled `useReducer` engine: rejected — would duplicate XState's guard/action evaluation logic and lose DevTools.
- XState parallel states (one per step): rejected — overly complex machine topology; `currentStepId` context is simpler and equally correct.

---

## R-002: Ant Design 5 + Tailwind CSS v4 Integration

**Decision**: Disable Tailwind's CSS preflight reset in `global.css` using `@layer base` blocking; use Tailwind v4's `@source` directive to scope utility scanning. Ant Design's CSS-in-JS styles are injected via `StyleProvider` with `hashPriority: "high"` to ensure specificity over Tailwind utilities when needed.

**Rationale**: Ant Design v5 injects component styles via `@ant-design/cssinjs` at runtime. Tailwind's preflight (`*, *::before, *::after { box-sizing: border-box; margin: 0 }` etc.) resets browser defaults that Ant Design also overrides — causing conflicts especially on form controls, typography, and list elements. The recommended solution is to either:
1. Disable preflight entirely and rely on Ant Design's own normalisation, or
2. Use `@layer base` to wrap preflight so Ant Design's higher-specificity rules win.

Both approaches work; **option 1 is chosen** as it avoids maintaining two competing reset layers.

**Configuration**:
```css
/* src/styles/global.css */
@import "tailwindcss" layer(utilities);   /* import only utilities layer, skip base/preflight */
@source "../";
```

```typescript
// src/App.tsx — wrap with Ant Design StyleProvider for priority control
import { StyleProvider } from '@ant-design/cssinjs';
<StyleProvider hashPriority="high">
  <ConfigProvider theme={antdTheme}>
    <App />
  </ConfigProvider>
</StyleProvider>
```

**Alternatives considered**:
- `corePlugins: { preflight: false }` (Tailwind v3 approach): not available in Tailwind v4's CSS-first config — rejected.
- Full Tailwind + custom Ant Design theme tokens: too much boilerplate for a demo app — rejected.

---

## R-003: XState v5 Actor Wrapped in React Context

**Decision**: Create a `WorkflowProvider` that calls `useMachine(workflowMachine, { input })` from `@xstate/react`, then places the returned `[snapshot, send]` pair into a React Context value. The `useWorkflow()` hook reads from that context.

**Rationale**: This satisfies both the spec clarification (React Context distribution) and the user requirement (XState for engine logic). The Context is the distribution vehicle; XState is the state implementation. Step components call `useWorkflow()` — they are unaware of XState. The `send` function is aliased to typed action dispatchers in the hook's return value.

**Pattern**:
```typescript
const WorkflowContext = createContext<WorkflowContextValue | null>(null);

export function WorkflowProvider({ schema, registry, persistenceKey, onComplete, children }) {
  validateSchema(schema);               // throws WorkflowSchemaError synchronously
  const [snapshot, send] = useMachine(workflowMachine, {
    input: { schema, persistenceKey },
  });

  // Persist on every state change
  useEffect(() => {
    if (persistenceKey) {
      localStorage.setItem(persistenceKey, JSON.stringify({
        currentStepId: snapshot.context.currentStepId,
        stepData: snapshot.context.stepData,
        history: snapshot.context.history,
      }));
    }
  }, [snapshot.context, persistenceKey]);

  // Fire onComplete when machine reaches 'complete' final state
  useEffect(() => {
    if (snapshot.status === 'done' && onComplete) {
      onComplete(snapshot.context.stepData);
    }
  }, [snapshot.status, onComplete, snapshot.context.stepData]);

  const value: WorkflowContextValue = {
    schema,
    registry,
    currentStepId: snapshot.context.currentStepId,
    stepData: snapshot.context.stepData,
    history: snapshot.context.history,
    canAdvance: snapshot.can({ type: 'NEXT' }),
    canGoBack: snapshot.can({ type: 'BACK' }),
    updateStepData: (data) => send({ type: 'UPDATE_STEP_DATA', data }),
    advance: () => send({ type: 'NEXT' }),
    goBack: () => send({ type: 'BACK' }),
  };

  return <WorkflowContext.Provider value={value}>{children}</WorkflowContext.Provider>;
}
```

**Alternatives considered**:
- Pass `send` directly to step components: rejected — violates prop-drilling prohibition (FR-011/constitution).
- Zustand store: rejected — adds external dependency without benefit over XState's own context.

---

## R-004: Schema Validation — Cycle Detection Algorithm

**Decision**: Implement DFS cycle detection in `validator.ts` using a standard "white-grey-black" colouring algorithm over the step graph constructed from all `TransitionRule.target` references.

**Rationale**: Depth-first search with three node states (unvisited / currently on stack / fully explored) reliably detects all directed cycles in O(V + E) time. For workflows with up to 20 steps and ~5 transitions each, this runs in microseconds at schema load time.

**Algorithm**:
```typescript
type Color = 'white' | 'grey' | 'black';

function detectCycle(schema: WorkflowSchema): string | null {
  const colors = new Map<string, Color>(schema.steps.map(s => [s.id, 'white']));

  function dfs(stepId: string, path: string[]): string | null {
    colors.set(stepId, 'grey');
    const step = schema.steps.find(s => s.id === stepId);
    for (const rule of step?.transitions ?? []) {
      const color = colors.get(rule.target);
      if (color === 'grey') return [...path, stepId, rule.target].join(' → ');
      if (color === 'white') {
        const cycle = dfs(rule.target, [...path, stepId]);
        if (cycle) return cycle;
      }
    }
    colors.set(stepId, 'black');
    return null;
  }

  for (const step of schema.steps) {
    if (colors.get(step.id) === 'white') {
      const cycle = dfs(step.id, []);
      if (cycle) return cycle;
    }
  }
  return null;
}
```

**Alternatives considered**:
- Topological sort (Kahn's algorithm): equivalent complexity but less natural for directed graph with multiple entry points — rejected.
- Runtime detection (per transition): causes user-visible infinite loops before detection — rejected per spec.

---

## R-005: localStorage Persistence Strategy

**Decision**: Persist only the serialisable parts of `WorkflowMachineContext` (`currentStepId`, `stepData`, `history`) to `localStorage`. The `WorkflowSchema` itself (which contains non-serialisable predicate functions) is always re-loaded from source. On `WorkflowProvider` mount, if a persisted snapshot exists for `persistenceKey`, hydrate the initial machine context from it.

**Rationale**: XState v5's `snapshot` object is not directly JSON-serialisable when guards/context contain functions. The safe approach is to serialise only the data-bearing parts (`currentStepId`, `stepData`, `history`), which are plain objects/strings. On hydration, we reconstruct the machine context by merging saved data into the initial context via `useMachine`'s `context` option override.

**Hydration pattern**:
```typescript
function loadSavedContext(persistenceKey: string, schema: WorkflowSchema): Partial<WorkflowMachineContext> {
  try {
    const raw = localStorage.getItem(persistenceKey);
    if (!raw) return {};
    const saved = JSON.parse(raw) as { currentStepId: string; stepData: StepDataMap; history: string[] };
    // Validate that saved step IDs still exist in the current schema
    const validIds = new Set(schema.steps.map(s => s.id));
    if (!validIds.has(saved.currentStepId)) return {};   // schema changed, discard
    return saved;
  } catch {
    return {};
  }
}
```

**Alternatives considered**:
- XState's built-in `snapshot` persistence API: not yet stable for context-with-functions in v5 — rejected.
- Session storage (tab-scoped only): rejected — user requirement specifies localStorage.

---

## R-006: Back-Navigation Forward-State Invalidation

**Decision**: When the user triggers `BACK` and then modifies step data (by dispatching `UPDATE_STEP_DATA`), the engine invalidates all `stepData` entries for steps that appear after the *current* step in the recorded `history` array.

**Implementation**: The `goBack` action not only pops `history` and changes `currentStepId` — it also slices `stepData` to remove all keys for steps beyond the rolled-back point. The `UPDATE_STEP_DATA` event triggered from the now-active (previous) step then overwrites that step's data, leaving a clean state for re-evaluation of transitions.

```typescript
function clearForwardState(
  stepData: StepDataMap,
  history: string[],
  newCurrentId: string
): StepDataMap {
  // Steps to keep: everything in history up to and including newCurrentId
  const keepSet = new Set([...history.slice(0, history.indexOf(newCurrentId) + 1), newCurrentId]);
  return Object.fromEntries(Object.entries(stepData).filter(([id]) => keepSet.has(id)));
}
```

**Alternatives considered**:
- Preserve forward state and invalidate only on actual data change: complex diffing logic and higher risk of stale conditional branches — rejected.
- Prompt user before clearing (clarification Q5, Option C): rejected by user — clean invalidation chosen.

---

## R-007: Test Strategy

**Decision**: Three-layer test pyramid:
1. **Unit** (Vitest + `@testing-library/react` + `jsdom`): test `validator.ts`, `machine.ts`, `transitions.ts`, `ComponentRegistry.ts`, and each UI component in isolation. Coverage target: ≥ 80 % line + branch.
2. **Integration** (Vitest + RTL): render `WorkflowProvider` + full component tree with a real schema; simulate user interactions; assert on rendered output and context values.
3. **E2E** (Playwright): run against `vite preview` build; test full user journeys end-to-end in a real browser.

**Coverage tooling**: `@vitest/coverage-v8`. CI fails if line or branch coverage drops below 80 %.

**Alternatives considered**:
- Cypress instead of Playwright: Playwright is faster in CI (parallel workers) and has first-class TypeScript support — Playwright chosen.
- 100% coverage target: overkill for a demo app — 80 % threshold matches constitution requirement.
