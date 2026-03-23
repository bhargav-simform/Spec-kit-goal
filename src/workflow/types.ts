import type React from 'react';

// ── Core schema types ─────────────────────────────────────────────────────────

export interface WorkflowSchema {
  /** Unique identifier for this workflow definition. Used as localStorage key prefix. */
  readonly id: string;
  /** The `id` of the first StepDefinition to render when the workflow starts. */
  readonly initialStep: string;
  /** Ordered array of all step definitions. Order determines stepper display order. */
  readonly steps: readonly StepDefinition[];
}

export interface StepDefinition {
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
   */
  readonly terminal?: boolean;
  /**
   * Outbound transition rules. Evaluated in declaration order at NEXT time.
   * An empty array means the step has no outbound transitions (treated as terminal).
   */
  readonly transitions: readonly TransitionRule[];
  /**
   * Arbitrary schema-defined metadata passed to the step component as-is.
   */
  readonly metadata?: Readonly<Record<string, unknown>>;
}

export interface TransitionRule {
  /** The `id` of the step to navigate to when this rule is selected. */
  readonly target: string;
  /**
   * Optional typed predicate evaluated synchronously against the accumulated
   * WorkflowState at transition time. If omitted, the rule is unconditional.
   */
  readonly condition?: (state: WorkflowState) => boolean;
}

// ── Runtime state types ────────────────────────────────────────────────────────

/**
 * Flat namespace of all step data collected so far.
 * Key: step ID. Value: the data object submitted by that step's component.
 */
export type WorkflowState = Readonly<Record<string, Readonly<Record<string, unknown>>>>;

/** Mutable internal type used inside the XState machine context. */
export type StepDataMap = Record<string, Record<string, unknown>>;

export interface WorkflowMachineContext {
  readonly schema: WorkflowSchema;
  currentStepId: string;
  stepData: StepDataMap;
  history: string[];
}

// ── Component registry types ──────────────────────────────────────────────────

export type StepTypeIdentifier = string;

/** Props that every registered step component MUST accept. */
export interface StepComponentProps {
  definition: StepDefinition;
  workflowState: WorkflowState;
  onDataChange: (data: Record<string, unknown>) => void;
}

export type StepComponent = React.ComponentType<StepComponentProps>;

export interface IComponentRegistry {
  register(type: StepTypeIdentifier, component: StepComponent): void;
  get(type: StepTypeIdentifier): StepComponent | undefined;
  has(type: StepTypeIdentifier): boolean;
  unregister(type: StepTypeIdentifier): boolean;
  list(): StepTypeIdentifier[];
}

// ── Context value exposed to consumers ───────────────────────────────────────

export interface WorkflowContextValue {
  schema: WorkflowSchema;
  registry: IComponentRegistry;
  currentStepId: string;
  currentStep: StepDefinition;
  workflowState: WorkflowState;
  history: string[];
  canAdvance: boolean;
  canGoBack: boolean;
  isCompleted?: boolean;
  updateStepData(data: Record<string, unknown>): void;
  advance(): void;
  goBack(): void;
}

// ── Persistence ───────────────────────────────────────────────────────────────

export interface PersistedWorkflowState {
  schemaId: string;
  currentStepId: string;
  stepData: StepDataMap;
  history: string[];
  savedAt: string;
}
