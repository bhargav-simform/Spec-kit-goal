# Data Model: Visual Workflow Canvas Editor

**Feature**: `002-visual-workflow-canvas`  
**Phase**: 1 — Design  
**Date**: 2026-03-23  
**Source**: [spec.md](./spec.md), [research.md](./research.md)

---

## Overview

The canvas editor introduces three new core types (`CanvasNode`, `CanvasEdge`, `CanvasState`) that exist purely in the browser — they are never persisted to a server. A pure transform function bridges these types to the existing `WorkflowSchema` runtime model.

All NEW types live in `src/canvas/types.ts`.  
All EXISTING types (unchanged) live in `src/workflow/types.ts`.

---

## New Types

### `CanvasPosition`

```typescript
/** 2D position of a node in canvas coordinates (pixels, relative to canvas origin). */
export interface CanvasPosition {
  readonly x: number;
  readonly y: number;
}
```

---

### `CanvasNode`

Visual + semantic representation of one workflow step on the canvas.  
Maps 1-to-1 to a `StepDefinition` in the exported `WorkflowSchema`.

```typescript
/**
 * Visual representation of a workflow step on the canvas.
 * Corresponds to one StepDefinition in the exported WorkflowSchema.
 */
export interface CanvasNode {
  /** Unique identifier within the canvas. Becomes StepDefinition.id on export. */
  readonly id: string;

  /**
   * Step component type. Must be one of the built-in types or a registered custom type.
   * Built-in: 'info' | 'form' | 'confirmation' | 'approval'
   */
  readonly type: string;

  /** Human-readable label shown in the node box and WorkflowStepper on export. */
  readonly label: string;

  /** Optional longer description for the step. */
  readonly description?: string;

  /** Position of the node's top-left corner in canvas coordinates. */
  readonly position: CanvasPosition;

  /**
   * Step-type-specific metadata.
   * Passed through as StepDefinition.metadata on export.
   * See CanvasNodeMetadata union type below for per-type shape.
   */
  readonly metadata: CanvasNodeMetadata;

  /** If true, this node is the workflow's starting step (maps to WorkflowSchema.initialStep). */
  readonly isInitial: boolean;

  /** If true, this step ends the workflow (maps to StepDefinition.terminal = true). */
  readonly isTerminal: boolean;
}
```

---

### `CanvasNodeMetadata` (union by step type)

Step types have different metadata shapes. Each is typed separately and unioned.

```typescript
/** Metadata for an 'info' step node. */
export interface InfoNodeMetadata {
  readonly type: 'info';
  readonly content: string;
}

/** A single form field definition. */
export interface FormFieldDef {
  readonly name: string;
  readonly label: string;
  readonly fieldType: 'text' | 'email' | 'number' | 'select' | 'radio';
  readonly required?: boolean;
  readonly options?: ReadonlyArray<{ label: string; value: string }>;
}

/** Metadata for a 'form' step node. */
export interface FormNodeMetadata {
  readonly type: 'form';
  readonly fields: ReadonlyArray<FormFieldDef>;
}

/** A single confirmation review section referencing collected field names. */
export interface ConfirmationSectionDef {
  readonly title: string;
  readonly fields: ReadonlyArray<string>; // field names from earlier form steps
}

/** Metadata for a 'confirmation' step node. */
export interface ConfirmationNodeMetadata {
  readonly type: 'confirmation';
  readonly sections: ReadonlyArray<ConfirmationSectionDef>;
}

/** Metadata for an 'approval' step node. */
export interface ApprovalNodeMetadata {
  readonly type: 'approval';
  readonly question: string;
}

/** Metadata for a node whose type is not one of the 4 built-ins. */
export interface UnknownNodeMetadata {
  readonly type: string;
  readonly [key: string]: unknown;
}

/** Discriminated union of all possible canvas node metadata shapes. */
export type CanvasNodeMetadata =
  | InfoNodeMetadata
  | FormNodeMetadata
  | ConfirmationNodeMetadata
  | ApprovalNodeMetadata
  | UnknownNodeMetadata;
```

---

### `CanvasEdge`

Directed connection between two nodes. Maps to a `TransitionRule` on export.

```typescript
/**
 * Directed connection between two canvas nodes.
 * Maps to a TransitionRule in the exported WorkflowSchema.
 */
export interface CanvasEdge {
  /** Unique identifier for this edge within the canvas. */
  readonly id: string;

  /** The id of the source (outgoing) CanvasNode. */
  readonly sourceNodeId: string;

  /** The id of the target (incoming) CanvasNode. */
  readonly targetNodeId: string;

  /**
   * Optional human-readable condition label (e.g., "role === 'admin'").
   * Stored as a string in this phase; NOT converted to a function.
   * Appears as a label on the arrow in the canvas.
   * Embedded in the exported schema's source step metadata under __conditionLabel.
   */
  readonly conditionLabel?: string;
}
```

---

### `CanvasViewport`

Tracks the pan position and zoom level of the canvas viewport.

```typescript
/** Current pan + zoom state of the React Flow viewport. */
export interface CanvasViewport {
  /** Horizontal pan offset in pixels. */
  readonly x: number;
  /** Vertical pan offset in pixels. */
  readonly y: number;
  /** Zoom level (1.0 = 100%, 0.5 = 50%, 2.0 = 200%). */
  readonly zoom: number;
}
```

---

### `CanvasState`

Complete serialisable state of the canvas editor. This is what gets saved to `localStorage` and restored on page load.

```typescript
/**
 * Complete, serialisable state of the canvas editor session.
 * Written to localStorage; must remain JSON-serialisable (no functions).
 */
export interface CanvasState {
  /**
   * Identifier for the canvas session.
   * Used as the localStorage key prefix and as WorkflowSchema.id on export.
   */
  readonly schemaId: string;

  /** All step nodes currently on the canvas. */
  readonly nodes: ReadonlyArray<CanvasNode>;

  /** All directed connections currently on the canvas. */
  readonly edges: ReadonlyArray<CanvasEdge>;

  /** Last known viewport state, restored on re-open. */
  readonly viewport: CanvasViewport;

  /** ISO 8601 timestamp of the last canvas modification. */
  readonly lastModified: string;
}
```

---

### `CanvasHistoryState`

Internal type used by `useCanvasHistory` — not serialised to localStorage.

```typescript
/** Internal undo/redo history state — NOT persisted. */
export interface CanvasHistoryState {
  /** Past snapshots (oldest first). Capped at 20. */
  readonly past: ReadonlyArray<CanvasState>;
  /** Current active canvas state. */
  readonly present: CanvasState;
  /** Undone states available for redo (most recent first). Capped at 20. */
  readonly future: ReadonlyArray<CanvasState>;
}
```

---

### `CanvasExportError`

Typed error thrown by `canvasStateToWorkflowSchema` when the canvas is in an invalid state for export.

```typescript
/** Error thrown when canvas state cannot be exported as a valid WorkflowSchema. */
export class CanvasExportError extends Error {
  constructor(
    public readonly reason:
      | 'NO_NODES'
      | 'MISSING_INITIAL'
      | 'MISSING_TERMINAL'
      | 'CYCLE_DETECTED'
      | 'DUPLICATE_IDS'
      | 'VALIDATION_FAILED',
    message: string,
  ) {
    super(message);
    this.name = 'CanvasExportError';
  }
}
```

---

## Transform: `CanvasState → WorkflowSchema`

Location: `src/canvas/transform.ts`

```typescript
import type { WorkflowSchema, StepDefinition, TransitionRule } from '@workflow/types';
import type { CanvasState, CanvasNode, CanvasEdge } from './types';
import { CanvasExportError } from './types';
import { validateSchema } from '@workflow/engine'; // existing validator

/**
 * Converts a CanvasState to a WorkflowSchema suitable for the existing runtime.
 *
 * @throws {CanvasExportError} if the canvas state is invalid for export.
 * @throws {ValidationError} (from validateSchema) if output schema fails validation.
 */
export function canvasStateToWorkflowSchema(state: CanvasState): WorkflowSchema {
  // Guard: at least one node
  if (state.nodes.length === 0) {
    throw new CanvasExportError('NO_NODES', 'Add at least one step to create a workflow.');
  }

  // Guard: exactly one initial node
  const initialNodes = state.nodes.filter((n) => n.isInitial);
  if (initialNodes.length === 0) {
    throw new CanvasExportError('MISSING_INITIAL', 'Set one step as the starting step before exporting.');
  }

  // Guard: at least one terminal node
  const terminalNodes = state.nodes.filter((n) => n.isTerminal);
  if (terminalNodes.length === 0) {
    throw new CanvasExportError('MISSING_TERMINAL', 'Mark at least one step as the end step before exporting.');
  }

  // Guard: duplicate node IDs
  const ids = state.nodes.map((n) => n.id);
  const hasDuplicates = ids.length !== new Set(ids).size;
  if (hasDuplicates) {
    throw new CanvasExportError('DUPLICATE_IDS', 'All step IDs must be unique.');
  }

  // Guard: cycle detection (DFS)
  if (hasCycle(state.nodes, state.edges)) {
    throw new CanvasExportError('CYCLE_DETECTED', 'The workflow contains a circular connection. Remove the cycle before exporting.');
  }

  // Build StepDefinition array
  const steps: StepDefinition[] = state.nodes.map((node) => {
    const outgoingEdges = state.edges.filter((e) => e.sourceNodeId === node.id);
    const transitions: TransitionRule[] = outgoingEdges.map((edge) => ({
      target: edge.targetNodeId,
      // condition functions are omitted in this phase (string labels only)
    }));

    const { type: _type, ...metadataRest } = node.metadata;
    const metadata: Record<string, unknown> = { ...metadataRest };

    // Embed condition labels in metadata for reference (non-executable)
    if (outgoingEdges.some((e) => e.conditionLabel)) {
      metadata.__conditionLabels = Object.fromEntries(
        outgoingEdges
          .filter((e) => e.conditionLabel)
          .map((e) => [e.targetNodeId, e.conditionLabel]),
      );
    }

    return {
      id: node.id,
      type: node.type,
      label: node.label,
      ...(node.description ? { description: node.description } : {}),
      terminal: node.isTerminal || undefined,
      transitions,
      metadata: Object.keys(metadata).length > 0 ? metadata : undefined,
    } satisfies StepDefinition;
  });

  const schema: WorkflowSchema = {
    id: state.schemaId,
    initialStep: initialNodes[0].id,
    steps,
  };

  // Final validation with existing validator
  validateSchema(schema); // throws ValidationError on failure

  return schema;
}

/** Detects cycles using iterative DFS. Returns true if any cycle exists. */
function hasCycle(nodes: ReadonlyArray<CanvasNode>, edges: ReadonlyArray<CanvasEdge>): boolean {
  const adjacency = new Map<string, string[]>();
  for (const node of nodes) adjacency.set(node.id, []);
  for (const edge of edges) adjacency.get(edge.sourceNodeId)?.push(edge.targetNodeId);

  const WHITE = 0, GRAY = 1, BLACK = 2;
  const color = new Map<string, number>(nodes.map((n) => [n.id, WHITE]));

  function dfs(nodeId: string): boolean {
    color.set(nodeId, GRAY);
    for (const neighbor of adjacency.get(nodeId) ?? []) {
      if (color.get(neighbor) === GRAY) return true;
      if (color.get(neighbor) === WHITE && dfs(neighbor)) return true;
    }
    color.set(nodeId, BLACK);
    return false;
  }

  for (const node of nodes) {
    if (color.get(node.id) === WHITE && dfs(node.id)) return true;
  }
  return false;
}
```

---

## Entity Relationships

```
CanvasState
  ├── nodes: CanvasNode[]  ──────────────────────────────► StepDefinition
  │     ├── id                                              ├── id
  │     ├── type                                            ├── type
  │     ├── label                                           ├── label
  │     ├── metadata: CanvasNodeMetadata                    ├── terminal?
  │     ├── isInitial ──────────────────────────────────►   │  (WorkflowSchema.initialStep)
  │     └── isTerminal ──────────────────────────────────►  ├── terminal: true
  │
  └── edges: CanvasEdge[]  ─────────────────────────────► TransitionRule (per source node)
        ├── id                                              ├── target
        ├── sourceNodeId                                    └── (condition: omitted in phase 1)
        ├── targetNodeId
        └── conditionLabel?

CanvasHistoryState  (NOT serialised — runtime only)
  ├── past: CanvasState[]    (max 20)
  ├── present: CanvasState
  └── future: CanvasState[]  (max 20)
```

---

## Validation Rules

| Rule | Entity | Message |
|------|--------|---------|
| At least one node | `CanvasState.nodes` | "Add at least one step to create a workflow." |
| Exactly one `isInitial` node | `CanvasState.nodes` | "Set one step as the starting step before exporting." |
| At least one `isTerminal` node | `CanvasState.nodes` | "Mark at least one step as the end step before exporting." |
| No duplicate `id` values | `CanvasState.nodes` | "All step IDs must be unique." |
| No cycles in edge graph | `CanvasState.edges` | "The workflow contains a circular connection. Remove the cycle before exporting." |
| No self-loop edges | `CanvasEdge` | "A step cannot connect to itself." |
| Full schema validation | `WorkflowSchema` | Delegates to existing `validateSchema()` |

---

## State Transitions (CanvasReducer Actions)

| Action | Payload | Effect |
|--------|---------|--------|
| `ADD_NODE` | `{ node: CanvasNode }` | Appends to `nodes[]` |
| `REMOVE_NODE` | `{ nodeId: string }` | Removes node + all edges referencing it |
| `MOVE_NODE` | `{ nodeId: string; position: CanvasPosition }` | Updates `position` on matching node |
| `UPDATE_NODE` | `{ nodeId: string; patch: Partial<CanvasNode> }` | Merges patch onto matching node |
| `SET_INITIAL` | `{ nodeId: string }` | Sets `isInitial = true` on target; clears all others |
| `TOGGLE_TERMINAL` | `{ nodeId: string }` | Flips `isTerminal` on matching node |
| `ADD_EDGE` | `{ edge: CanvasEdge }` | Appends to `edges[]` (self-loop guard applied) |
| `REMOVE_EDGE` | `{ edgeId: string }` | Removes matching edge |
| `UPDATE_EDGE` | `{ edgeId: string; conditionLabel: string }` | Updates condition label on matching edge |
| `UNDO` | — | Pops from `past` → `present`; pushes old `present` to `future` |
| `REDO` | — | Pops from `future` → `present`; pushes old `present` to `past` |
| `RESTORE` | `{ state: CanvasState }` | Replaces `present` (used for localStorage restore) |
| `CLEAR` | — | Resets to empty canvas state |
