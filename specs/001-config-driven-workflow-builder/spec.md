# Feature Specification: Config-Driven Workflow Builder

**Feature Branch**: `001-config-driven-workflow-builder`  
**Created**: 2026-03-23  
**Status**: Draft  
**Input**: User description: "Build a Config-Driven Workflow Builder using the latest React and strictly TypeScript, where the entire UI and behavior are derived from a strongly typed workflow schema. The system must render workflow steps dynamically, manage transitions between steps based on configuration, and visually represent the workflow using a stepper or flow diagram. Define a typed workflow schema with steps, types, and transitions. Implement dynamic rendering using a component registry pattern. Build a workflow engine to handle step transitions and state management. Ensure UI updates are fully driven by schema (no hardcoded logic). Provide clear visual feedback for active, completed, and available steps."

## Clarifications

### Session 2026-03-23

- Q: When a user completes the last step of a workflow, what should happen? → A: Render a terminal step type (schema controls the final UI) AND fire an `onComplete(finalState)` callback (parent application controls follow-up behavior); both mechanisms are required.
- Q: How are transition conditions expressed in the workflow schema? → A: Plain TypeScript predicate functions embedded directly in the schema object — e.g., `condition: (state) => state.userType === 'admin'`.
- Q: How should the workflow engine hold and manage WorkflowState at runtime? → A: React Context + `useReducer` built into the engine; step components consume a typed `useWorkflow()` hook.
- Q: How should the engine handle a circular transition defined in the schema (step A → B → A)? → A: Detect at schema-load time and throw a typed `WorkflowSchemaError` before any rendering occurs.
- Q: What should happen when a user navigates back and changes input that previously influenced a conditional branch? → A: Invalidate and clear all WorkflowState collected after the edited step; re-advance from a clean slate for all steps beyond the edit point.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Schema-Driven Step Rendering (Priority: P1)

A developer provides a workflow schema — a structured configuration object that describes the workflow's steps, the type of each step, and any metadata. The application reads that schema and renders each step as the appropriate UI component, entirely without any hardcoded step logic in the rendering layer.

**Why this priority**: This is the core value proposition of the entire system. Without a working schema-to-UI pipeline, no other story can be demonstrated or tested.

**Independent Test**: Define a schema with three steps of different types (e.g., a form step, an information step, and a confirmation step). Load the schema into the system and verify that each step renders using the component assigned to its type in the component registry — with no changes to non-schema source files.

**Acceptance Scenarios**:

1. **Given** a valid workflow schema defining three steps with distinct types, **When** the application loads the schema, **Then** each step renders using the component mapped to its declared type in the registry, with no hardcoded step references in the rendering layer.
2. **Given** a workflow schema that includes an unregistered step type, **When** the application processes that step, **Then** a clearly identifiable fallback component is rendered and an informative error message is displayed — the rest of the workflow continues to render correctly.
3. **Given** a schema with a single step, **When** the application renders it, **Then** the step is shown in an active state and navigation controls reflect that it is both the first and the only step.

---

### User Story 2 - Condition-Based Step Transitions (Priority: P2)

A user progresses through a multi-step workflow. The workflow engine evaluates the defined transition rules from the current step's configuration to determine which step to navigate to next. The user never sees or interacts with transition logic directly — they only interact with the rendered steps and navigation controls.

**Why this priority**: Transitions are what turn a list of rendered steps into a meaningful workflow. This story delivers the core runtime behavior on top of the rendering foundation from P1.

**Independent Test**: Define a schema with a branching transition: if a particular condition gathered in step 1 is true, the workflow advances to step 2A; otherwise it advances to step 2B. Verify that both paths are navigated correctly by exercising each condition independently.

**Acceptance Scenarios**:

1. **Given** a linear workflow where each step has exactly one successor, **When** the user completes a step and triggers "Next", **Then** the workflow engine advances to the next step as defined in the schema without any hardcoded step-ordering logic.
2. **Given** a workflow step with conditional transitions (multiple possible successors based on collected state), **When** the user completes the step, **Then** the engine evaluates the transition conditions against the current workflow state and navigates to the correct successor step.
3. **Given** a user on a step that has a "Previous" transition defined, **When** the user triggers "Back", **Then** the workflow navigates to the predecessor step and restores that step's previously entered state.
4. **Given** a workflow where the current step has no valid transition target (e.g., a condition cannot be resolved), **When** a transition is attempted, **Then** the user receives a clear, non-technical error message and remains on the current step.
5. **Given** a user who navigates back to a previously completed step and changes an input that influenced a conditional branch, **When** the user advances again, **Then** the engine clears all WorkflowState collected after the edited step and re-evaluates transitions from that point with the new input, discarding any state from the now-invalidated branch.

---

### User Story 3 - Visual Progress Representation (Priority: P3)

A user can see the overall structure of the workflow at a glance via a stepper or flow diagram that visually reflects which steps are completed, which step is currently active, and which steps are still available. The visual representation is generated entirely from the schema — no manual wiring is required.

**Why this priority**: Progress visibility significantly improves usability and trust, but the system is functionally usable (P1 + P2) before it is added.

**Independent Test**: Load a schema with five steps and progress through three of them. Verify that the visual indicator marks three steps as completed, one as active, and one as upcoming — and that this updates correctly after each transition.

**Acceptance Scenarios**:

1. **Given** a loaded workflow schema, **When** the progress view is rendered, **Then** all steps defined in the schema appear in the visual representation in the correct order, with no additional configuration beyond the schema.
2. **Given** a user who has completed two steps and is on the third, **When** the progress view is displayed, **Then** completed steps are visually distinguishable from the active step and from future steps, using distinct and accessible visual treatments.
3. **Given** a workflow schema that is updated at runtime (e.g., new steps conditionally revealed), **When** the condition is met, **Then** the progress view updates to reflect the new structure without a full page reload.

---

### User Story 4 - Component Registry Management (Priority: P4)

A developer registers a new step type by adding an entry to the component registry — mapping a string type identifier to a React component — without modifying any workflow engine or rendering orchestration code. The newly registered type is immediately available for use in any workflow schema.

**Why this priority**: This story delivers the extensibility model that keeps the system schema-driven long-term. It builds on top of P1–P3 but is not required for the core runtime to function.

**Independent Test**: Register a new component type `"approval"` in the registry. Then define a schema that includes a step of type `"approval"`. Verify that the step renders using the registered component without touching any orchestration or engine code.

**Acceptance Scenarios**:

1. **Given** the component registry contains a mapping from `"approval"` to an ApprovalStep component, **When** a schema step with `type: "approval"` is encountered during rendering, **Then** the ApprovalStep component is rendered for that step.
2. **Given** a developer removes a component mapping from the registry, **When** a schema step references that removed type, **Then** the fallback component is rendered and the rest of the workflow continues uninterrupted.
3. **Given** the same type identifier registered twice (an override), **When** a step of that type is rendered, **Then** the most recently registered component is used.

---

### Edge Cases

- What happens when the workflow schema is missing required fields (e.g., no steps array, no initial step pointer)? The engine MUST throw a typed `WorkflowSchemaError` at initialization and render nothing.
- How does the system behave when a circular transition is defined (step A → step B → step A)? The engine MUST detect the cycle during schema-load via depth-first graph traversal and throw a typed `WorkflowSchemaError` before any rendering occurs.
- What happens when workflow state collected in a previous step is referenced but missing in a transition condition?
- How does the progress display handle a workflow with a very large number of steps (e.g., 20+)?
- What happens when the user navigates back and changes input that previously influenced a conditional branch? When a user edits a step they have already submitted, the engine MUST clear all WorkflowState collected after that step and re-evaluate transitions from the edit point with the updated input. Any state from the previously followed branch is permanently discarded.
- What happens when a terminal step is reached but no `onComplete` callback was provided by the parent application?

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The system MUST accept a workflow schema as its primary input and derive all UI structure, step content, and transition logic exclusively from that schema — no step logic may be hardcoded in rendering or orchestration layers.
- **FR-002**: The workflow schema MUST be expressible as a strongly typed structure, including step identifiers, step types, transition definitions (including any conditions), and step-level metadata.
- **FR-003**: The system MUST maintain a component registry that maps step type identifiers to renderable components; rendering MUST be resolved through the registry at runtime.
- **FR-004**: The workflow engine MUST evaluate transition rules against the current accumulated workflow state to determine the next step. Transition conditions MUST be expressed as typed TypeScript predicate functions embedded directly in the schema object (e.g., `condition: (state: WorkflowState) => boolean`). The engine resolves the target step by evaluating each transition's condition in declaration order and following the first match; an unconditional (default) transition is permitted as a final fallback.
- **FR-005**: The user interface MUST display the currently active step's component and provide navigation controls (at minimum: "Next" and "Back" where applicable) whose availability is determined by the schema. When the engine reaches a step marked as terminal in the schema, it MUST render that step's registered component (giving the schema author full control over the completion UI) AND invoke a caller-provided `onComplete(finalState: WorkflowState)` callback so the parent application can react (e.g., navigate away, submit data to an API). If no `onComplete` callback is provided, the engine MUST log a warning and remain on the terminal step without throwing.
- **FR-006**: The system MUST visually represent workflow progress, clearly distinguishing completed steps, the active step, and upcoming steps.
- **FR-007**: The system MUST preserve per-step state so that navigating back to a previously visited step restores the data the user entered.
- **FR-008**: The system MUST render a clearly visible fallback UI element when a schema references an unregistered step type, without crashing or breaking the rest of the workflow.
- **FR-009**: The system MUST expose a programmatic interface for registering, updating, and retrieving step components from the registry without modifying engine or orchestration source files.
- **FR-010**: The entire codebase for this feature MUST be written in strict TypeScript; no JavaScript source files are permitted.
- **FR-011**: The workflow engine MUST manage `WorkflowState` internally using React Context and `useReducer`. It MUST expose a typed `useWorkflow()` hook that step components use to read the current state and dispatch step-data updates. Direct prop-drilling of workflow state into step components is forbidden.
- **FR-012**: The workflow engine MUST validate the provided schema at initialization time before any rendering begins. Validation MUST detect: (a) missing required fields (no steps, no initial step identifier), and (b) circular transitions via depth-first traversal of the step graph. Both cases MUST result in a thrown `WorkflowSchemaError` with a descriptive message identifying the invalid configuration.
- **FR-013**: When a user edits a previously submitted step while navigating backward, the engine MUST invalidate and remove all WorkflowState entries collected at steps that come after the edited step in the execution history. Re-advancing from that step MUST evaluate transitions and render subsequent steps using only the updated state. No stale data from the prior branch may persist in WorkflowState.

### Key Entities

- **Workflow Schema**: The top-level configuration object describing a complete workflow — contains an ordered or graph-based collection of Step Definitions and a pointer to the initial step.
- **Step Definition**: A single node in the workflow schema — carries a unique identifier, a type string (used to look up the component registry), transition rules, and optional metadata (label, description, icon).
- **Transition Rule**: A definition of how the workflow moves from one step to another — includes a target step identifier and an optional typed predicate function `condition: (state: WorkflowState) => boolean` evaluated against the current Workflow State. An omitted condition is treated as unconditional (always matches).
- **Workflow State**: The accumulated runtime data collected across all steps visited so far — used as input for evaluating transition conditions. Managed internally by the Workflow Engine via `useReducer`; distributed to step components through React Context via the `useWorkflow()` hook.
- **Component Registry**: A runtime map from step type strings to React components — the sole mechanism by which the engine resolves what to render for a given step type.
- **Workflow Engine**: The runtime orchestrator that validates the schema at load time (throwing `WorkflowSchemaError` for missing fields or circular transitions), manages Workflow State via React Context + `useReducer`, evaluates Transition Rules, drives navigation between steps, and fires the `onComplete(finalState)` callback when a terminal step is reached. It exposes a `useWorkflow()` hook for step components and accepts an optional `onComplete` handler at initialization time.

## Assumptions

- Workflow schemas are provided statically (e.g., as imported TypeScript objects) in the initial version; runtime schema fetching from an API is out of scope unless explicitly requested later.
- Transition conditions are expressed as statically typed TypeScript predicate functions `(state: WorkflowState) => boolean` embedded in the schema object and evaluated synchronously; string-based expression languages, JSON-Logic, and imperative `engine.transitionTo()` calls are out of scope. Asynchronous validation (e.g., server-side checks between steps) is also out of scope for this iteration.
- Persistence of workflow state across browser sessions (e.g., `localStorage`) is out of scope; state is held in memory for the lifetime of the page.
- The visual progress component renders a linear stepper by default; non-linear (graph/diamond) flow diagrams may be offered as an optional enhancement in a later iteration.
- Accessibility (keyboard navigation, ARIA) for the progress indicator and navigation controls is in scope and must meet WCAG 2.1 AA standards.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A developer can introduce a new workflow (with different steps, types, and transitions) by providing only a new schema object — zero changes to rendering, engine, or registry source files are required.
- **SC-002**: A user can complete a 5-step linear workflow end-to-end in under 3 minutes, with all step transitions and progress updates occurring within 200 ms of user action on a standard developer machine.
- **SC-003**: 100% of schema-defined step types registered in the component registry render their mapped component correctly in automated rendering tests, with zero unhandled exceptions.
- **SC-004**: The system handles at least 10 distinct step types registered simultaneously without degradation in render correctness or transition accuracy.
- **SC-005**: Navigating back through up to 10 previously visited steps and then forward again preserves all user-entered state with 100% fidelity as verified by automated tests.
- **SC-006**: An unregistered step type never causes a runtime crash; the fallback component renders in 100% of such cases as verified by tests.
- **SC-007**: The TypeScript compiler reports zero errors under strict mode across the entire feature codebase.
