# Data Model: Config-Driven Workflow Builder

**Phase**: 1 — Design  
**Date**: 2026-03-23  
**Source**: spec.md Key Entities + research.md findings

---

## Entity Overview

```
WorkflowSchema
  └── steps: StepDefinition[]
        └── transitions: TransitionRule[]   ── condition: (WorkflowState) => boolean

ComponentRegistry
  └── Map<StepTypeIdentifier, StepComponent>

WorkflowMachineContext  (XState runtime context)
  ├── schema: WorkflowSchema
  ├── currentStepId: string
  ├── stepData: StepDataMap          ── Record<stepId, Record<string, unknown>>
  └── history: string[]              ── ordered stack of visited step IDs

WorkflowContextValue  (exposed via React Context / useWorkflow hook)
  ├── schema, registry, currentStepId, stepData, history
  ├── canAdvance: boolean
  ├── canGoBack: boolean
  ├── updateStepData(data): void
  ├── advance(): void
  └── goBack(): void
```

---

## Entity Definitions (TypeScript)

### WorkflowSchema

The top-level configuration object provided by the developer. Immutable after
`WorkflowProvider` is mounted; changing it requires unmounting and remounting the
provider.

```typescript
interface WorkflowSchema {
  /** Unique identifier for this workflow definition. Used as localStorage key prefix. */
  readonly id: string;

  /** The `id` of the first StepDefinition to render when the workflow starts. */
  readonly initialStep: string;

  /** Ordered array of all step definitions. Order determines stepper display order. */
  readonly steps: readonly StepDefinition[];
}
```

**Validation rules** (enforced by `validator.ts` at schema-load time):
- `id` must be a non-empty string.
- `initialStep` must match exactly one `step.id` in `steps`.
- `steps` must be a non-empty array.
- No two steps may share the same `id`.
- No circular transitions (DFS cycle detection across all `TransitionRule.target` refs).
- All `TransitionRule.target` values must reference a valid `step.id`.

---

### StepDefinition

A single node in the workflow graph. Contains rendering metadata and all outbound
transition rules.

```typescript
interface StepDefinition {
  /** Unique identifier within the workflow. Used as XState state name and context key. */
  readonly id: string;

  /**
   * Identifies which component to render for this step.
   * Looked up in ComponentRegistry at runtime.
   * Built-in values: 'form' | 'info' | 'confirmation' | 'approval'
   * Any string is valid; unregistered types render FallbackStep.
   */
  readonly type: string;

  /** Human-readable label shown in the WorkflowStepper progress indicator. */
  readonly label: string;

  /** Optional longer description shown as step subtitle. */
  readonly description?: string;

  /**
   * If true, this step is the terminal step of the workflow.
   * After rendering, the engine fires onComplete(finalState).
   * A workflow MUST have at least one terminal step.
   */
  readonly terminal?: boolean;

  /**
   * Outbound transition rules. Evaluated in declaration order at NEXT time.
   * First rule whose condition returns true (or has no condition) is followed.
   * An empty array means the step has no outbound transitions (treated as terminal).
   */
  readonly transitions: readonly TransitionRule[];

  /**
   * Arbitrary schema-defined metadata passed to the step component as-is.
   * Use for step-specific config (e.g., form field definitions, display copy).
   */
  readonly metadata?: Readonly<Record<string, unknown>>;
}
```

---

### TransitionRule

A single outbound edge from a `StepDefinition` to another step.

```typescript
interface TransitionRule {
  /**
   * The `id` of the step to navigate to when this rule is selected.
   * Must reference a valid StepDefinition.id in the same schema.
   */
  readonly target: string;

  /**
   * Optional typed predicate evaluated synchronously against the accumulated
   * WorkflowState at transition time.
   * If omitted, the rule is unconditional (always matches).
   * Predicate receives all step data collected so far.
   */
  readonly condition?: (state: WorkflowState) => boolean;
}
```

**Evaluation semantics** (implemented in `transitions.ts`):
1. Iterate `transitions` in declaration order.
2. Call `rule.condition(currentState)` if present; skip rule on `false`.
3. Return the first `rule.target` whose condition passes (or first unconditional rule).
4. If no rule matches → emit `WorkflowRuntimeError` and stay on current step.

---

### WorkflowState

The accumulated data collected across all visited steps, keyed by step ID. Used as the
`state` argument to `TransitionRule.condition` predicates.

```typescript
/**
 * Flat namespace of all step data collected so far.
 * Key: step ID. Value: the data object submitted by that step's component.
 * Immutable from the step component's perspective (read-only view).
 */
type WorkflowState = Readonly<Record<string, Readonly<Record<string, unknown>>>>;
```

**Lifecycle**:
- Created empty when the workflow initialises.
- Updated via `useWorkflow().updateStepData(data)` when the user interacts with a step.
- Forward-invalidated when the user navigates back and modifies a prior step
  (all keys for steps after the edit point are deleted — see R-006).
- Serialised to `localStorage` on every change (serialisable subset only).

---

### StepDataMap (internal alias)

```typescript
/** Mutable internal type used inside the XState machine context. */
type StepDataMap = Record<string, Record<string, unknown>>;
```

---

### WorkflowMachineContext

The XState machine's `context` shape. Held internally by the XState actor; not exposed
directly to step components (they consume `WorkflowContextValue` via the hook instead).

```typescript
interface WorkflowMachineContext {
  /** The validated schema that drives the entire machine. */
  readonly schema: WorkflowSchema;

  /** ID of the step currently being rendered. */
  currentStepId: string;

  /** All collected step data, keyed by step ID. */
  stepData: StepDataMap;

  /**
   * Navigation history stack (step IDs visited before the current step).
   * Used to power the Back button and forward-state invalidation.
   */
  history: string[];
}
```

---

### ComponentRegistry

The runtime lookup table that maps step type strings to renderable React components.

```typescript
type StepTypeIdentifier = string;

/**
 * Props that every registered step component MUST accept.
 * All interaction with the workflow engine goes through these props.
 */
interface StepComponentProps {
  /** The step definition currently being rendered (from the schema). */
  definition: StepDefinition;

  /**
   * Read-only view of all workflow state collected so far.
   * Step components use this to pre-populate fields or display summaries.
   */
  workflowState: WorkflowState;

  /**
   * Called by the step component whenever the user changes an input field.
   * The engine stores this data in WorkflowState[currentStepId].
   * Does NOT trigger a transition — that is controlled by the Next button.
   */
  onDataChange: (data: Record<string, unknown>) => void;
}

type StepComponent = React.ComponentType<StepComponentProps>;

interface IComponentRegistry {
  /** Register a component for a step type. Overwrites any existing mapping. */
  register(type: StepTypeIdentifier, component: StepComponent): void;

  /**
   * Retrieve the component for a step type.
   * Returns undefined if the type is not registered.
   */
  get(type: StepTypeIdentifier): StepComponent | undefined;

  /** Returns true if a mapping exists for the given type. */
  has(type: StepTypeIdentifier): boolean;

  /** Remove a mapping. Returns true if it existed. */
  unregister(type: StepTypeIdentifier): boolean;

  /** List all registered type identifiers. */
  list(): StepTypeIdentifier[];
}
```

---

### WorkflowContextValue

The shape exposed by the `useWorkflow()` hook to all child components.

```typescript
interface WorkflowContextValue {
  // ── Schema access ──────────────────────────────────────────────
  /** The validated workflow schema. */
  schema: WorkflowSchema;

  /** The component registry instance. */
  registry: IComponentRegistry;

  // ── Current state (read-only) ───────────────────────────────────
  /** ID of the step currently active. */
  currentStepId: string;

  /** All collected step data. */
  workflowState: WorkflowState;

  /** Navigation history (step IDs before current). */
  history: string[];

  /** True if the engine can advance to the next step from the current state. */
  canAdvance: boolean;

  /** True if there is a previous step to navigate back to. */
  canGoBack: boolean;

  // ── Actions (dispatchers) ───────────────────────────────────────
  /**
   * Update data for the current step.
   * Persisted to WorkflowState immediately; transition not triggered.
   */
  updateStepData(data: Record<string, unknown>): void;

  /**
   * Advance to the next step by evaluating the current step's TransitionRules.
   * No-op if canAdvance is false.
   */
  advance(): void;

  /**
   * Navigate back to the previous step.
   * Clears all WorkflowState collected after the previous step.
   * No-op if canGoBack is false.
   */
  goBack(): void;
}
```

---

### Error Types

```typescript
/** Thrown synchronously by validateSchema() during WorkflowProvider initialisation. */
class WorkflowSchemaError extends Error {
  readonly code: 'MISSING_FIELD' | 'DUPLICATE_ID' | 'INVALID_TARGET' | 'CIRCULAR_TRANSITION';
  readonly detail: string;   // human-readable description of the invalid configuration
  constructor(code: WorkflowSchemaError['code'], detail: string);
}

/** Thrown at runtime when no TransitionRule matches during a NEXT transition. */
class WorkflowRuntimeError extends Error {
  readonly stepId: string;   // the step from which transition was attempted
  readonly workflowId: string;
}
```

---

## State Transitions

```
[Machine states]

  ┌──────────────────────────────────────────────────────┐
  │                        active                        │
  │                                                      │
  │  NEXT  ──[guard: canAdvance]──► updateStepData       │
  │                                  + saveAndAdvance    │
  │                                                      │
  │  BACK  ──[guard: canGoBack]───► clearForwardState    │
  │                                  + goBack            │
  │                                                      │
  │  UPDATE_STEP_DATA  ───────────► updateStepData       │
  │                                                      │
  │  COMPLETE  ───────────────────────────────────────── ├──► complete (final)
  │                                                      │         │
  └──────────────────────────────────────────────────────┘         │
                                                             onComplete(stepData)
                                                             fired by Provider
```

---

## Built-in Step Types

| Type Identifier | Component | Description |
|----------------|-----------|-------------|
| `"form"` | `FormStep` | Ant Design Form; fields defined in `definition.metadata.fields` |
| `"info"` | `InfoStep` | Read-only content; copy defined in `definition.metadata.content` |
| `"confirmation"` | `ConfirmationStep` | Summarises all collected `workflowState`; used as terminal step |
| `"approval"` | `ApprovalStep` | Binary approve/reject decision; sets `workflowState[id].approved` |

---

## localStorage Schema

```typescript
/** Shape written to localStorage[`workflow:${schema.id}`] */
interface PersistedWorkflowState {
  /** Matches the schema.id to detect schema version changes. */
  schemaId: string;
  currentStepId: string;
  stepData: StepDataMap;
  history: string[];
  /** ISO timestamp of last save, for TTL/expiry checks if needed later. */
  savedAt: string;
}
```

**Migration rule**: If `schemaId` does not match the currently loaded schema's `id`, the
persisted snapshot is discarded and the workflow restarts from `initialStep`.
