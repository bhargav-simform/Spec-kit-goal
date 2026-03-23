# Research: Visual Workflow Canvas Editor

**Feature**: `002-visual-workflow-canvas`  
**Phase**: 0 — Pre-design research  
**Date**: 2026-03-23

---

## Research Questions

1. Which canvas/diagram library is best suited for React 19 + TypeScript + Ant Design 5?
2. What state management pattern best handles canvas state + undo/redo?
3. How should condition expressions on edges be stored and mapped to `TransitionRule`?
4. How should React Flow integrate with the existing design token system (`tokens.ts`)?
5. What is the most testable architecture for the canvas → schema transform?
6. How should circular-connection detection work?

---

## Q1 — Canvas / Diagram Library

### Candidates Evaluated

| Library | Stars | React 19 | TypeScript | Custom Nodes | Bundle (gz) | License |
|---------|-------|----------|------------|--------------|-------------|---------|
| **@xyflow/react (React Flow v12)** | 22k+ | ✅ | ✅ first-class | React components | ~200 kB | MIT |
| Konva.js / react-konva | 9k | ✅ | ✅ | Canvas API (imperative) | ~180 kB | MIT |
| React Diagrams (projectstorm) | 8k | ⚠️ (React 18) | ✅ | Yes but complex | ~300 kB | MIT |
| Custom SVG (no library) | — | ✅ | ✅ | Full control | ~0 kB | — |
| Mermaid.js | 67k | ✅ (output only) | ✅ | No (text syntax) | ~600 kB | MIT |

### Decision: **@xyflow/react (React Flow v12)**

**Rationale**:
- Custom nodes are standard React components, so Ant Design components (Tag, Typography, Card, Tooltip) work natively inside nodes — no custom rendering API to learn.
- Ships with: drag-to-connect edges, pan/zoom viewport, minimap, background grid, keyboard shortcuts, and `snapToGrid` — all required by the spec, all free.
- TypeScript-first: all hooks (`useNodesState`, `useEdgesState`, `useReactFlow`) and types (`Node`, `Edge`, `NodeChange`, `EdgeChange`) are fully typed.
- MIT licence, active maintenance (xyflow org), React 19 explicitly supported.
- `React.lazy` on `CanvasPage` offsets the ~200 kB bundle cost at startup.

**Alternatives rejected**:
- **Konva.js**: Imperative Canvas API is incompatible with the component-composition model of Ant Design; styling and accessibility are significantly harder.
- **React Diagrams**: Last tested with React 18; TypeScript types are incomplete; significantly more boilerplate for equivalent functionality.
- **Custom SVG**: Eliminates a dependency but requires implementing drag-to-connect, hit-testing, viewport transforms, and edge routing from scratch — weeks of work for a feature already provided by React Flow.

---

## Q2 — State Management Pattern

### Problem Statement

React Flow manages its own internal visual state (node positions, selected elements, zoom). The app needs to separately manage:
1. The **semantic canvas state** (`CanvasNode[]`, `CanvasEdge[]`) used for schema generation.
2. **Undo/redo history** (at least 20 operations).
3. **Persistence** to `localStorage`.

### Options Evaluated

| Option | Complexity | Undo/Redo | Persistence | Notes |
|--------|------------|-----------|-------------|-------|
| Zustand + temporal middleware | Medium | ✅ built-in | ✅ via middleware | Extra dependency (~12 kB) |
| `useReducer` + custom history hook | Low | ✅ manual | ✅ manual | No extra dependencies |
| Redux Toolkit | High | ✅ via redux-undo | ✅ via redux-persist | Over-engineered for one page |

### Decision: **`useReducer` + `useCanvasHistory` custom hook**

**Rationale**:
- No new state management dependency (avoids Zustand or Redux).
- `useCanvasHistory<CanvasState>` maintains three arrays: `past`, `present`, `future`, each capped at 20 entries.
- `dispatch` actions (`ADD_NODE`, `REMOVE_NODE`, `MOVE_NODE`, `ADD_EDGE`, `REMOVE_EDGE`, `UPDATE_NODE_METADATA`, `SET_INITIAL`, `SET_TERMINAL`) push to history before applying changes.
- `UNDO` / `REDO` swap `present` ↔ `past`/`future` — O(1), fully typed.
- `useCanvasPersistence` subscribes to `present` changes and writes to `localStorage` with debouncing (300 ms).
- Sync between React Flow's `useNodesState` and the app's `useCanvasHistory` is handled in a single top-level `CanvasPage` via event handlers: `onNodesChange`, `onEdgesChange`, `onConnect`.

---

## Q3 — Condition Expression Storage

### Context

The spec requires arrows to carry optional condition labels (e.g., `role === 'admin'`). These map to `TransitionRule` in the existing schema. The existing `TransitionRule` has:

```typescript
// From src/workflow/types.ts
interface TransitionRule {
  readonly target: string;
  readonly condition?: (state: WorkflowState) => boolean; // function — NOT serializable
}
```

### Problem

JavaScript functions are not JSON-serialisable. localStorage and JSON export cannot store functions.

### Decision: **String label in `CanvasEdge`; schema transform emits condition-less `TransitionRule`**

- `CanvasEdge.conditionLabel?: string` stores the condition expression as a plain string.
- On export, `canvasStateToWorkflowSchema()` emits a `TransitionRule` with `target` only (no `condition` function). The condition label is embedded in a `__conditionLabel` field within `metadata` of the source step if needed for display.
- Runtime player evaluates `condition` as a function — since conditions are omitted from visual schemas in this phase, all transitions are treated as unconditional (first matching transition wins).
- This is consistent with the spec assumption: "Condition expressions on arrows are stored as string labels in this phase; converting them to executable JavaScript functions is a future concern."

**Alternatives rejected**:
- **`eval()` / `new Function()`**: Security vulnerability (XSS + code injection risk). Rejected unconditionally. 
- **Storing the string as `condition` in the schema**: Would break TypeScript types (function ≠ string); existing runtime would choke on a string where a function is expected.

---

## Q4 — Design Token Integration

### Decision: Consume `tokens.ts` values in custom node components

- Import `tokens` from `src/styles/tokens.ts` in custom node components.
- Node background, border color, text color, and border-radius come from the token object.
- Node variant colours: start node uses `tokens.colorPrimary`; terminal node uses `tokens.colorSuccess`; regular nodes use neutral background.
- React Flow's `<Background>` and `<Controls>` accept `style` props — style them to match Ant Design's `#f0f2f5` surface colour.
- **No hard-coded hex values** in node component files (constitutionally required).

---

## Q5 — Testable Architecture for Canvas → Schema Transform

### Decision: Pure function `canvasStateToWorkflowSchema`

- `src/canvas/transform.ts` exports a single pure function:
  ```typescript
  export function canvasStateToWorkflowSchema(state: CanvasState): WorkflowSchema
  ```
- No React imports, no side effects, no localStorage access — this function can be unit-tested directly.
- `validateSchema` is applied inside the function; if validation fails, it throws a typed `CanvasExportError`.
- Separate test file `tests/unit/canvas/transform.test.ts` covers:
  - Linear workflow (A → B → C), B = initial, C = terminal
  - Branching workflow (A → B, A → C with condition labels)
  - Cycle detection (A → B → A) — verify error thrown
  - Missing initial node — verify error thrown
  - Missing terminal node — verify error thrown
  - Metadata passthrough for all 4 step types

---

## Q6 — Circular Connection Detection

### Decision: Depth-first search (DFS) cycle check before export

- `src/canvas/transform.ts` runs a DFS cycle-check over `CanvasEdge[]` before emitting the schema.
- The DFS is O(V + E) — negligible for ~20 nodes.
- During live editing, cycle detection runs on every edge change and sets a `hasCycle: true` flag in canvas state.
- React Flow renders a warning badge (Ant Design `Badge` with `status="warning"`) on any node that participates in a cycle.
- Export is blocked when `hasCycle === true`; the toolbar shows an `Alert` with `type="error"`.

---

## Summary of Decisions

| Area | Decision |
|------|----------|
| Canvas library | `@xyflow/react` v12 |
| State management | `useReducer` + `useCanvasHistory` hook |
| Undo/redo | Custom 20-slot history stack in `useCanvasHistory` |
| Condition labels | String-only in `CanvasEdge.conditionLabel`; no functions in schema |
| Token integration | Import from `tokens.ts`; no hard-coded values |
| Schema transform | Pure function `canvasStateToWorkflowSchema` in `src/canvas/transform.ts` |
| Cycle detection | DFS in transform + live badge display in canvas |
| Code splitting | `CanvasPage` wrapped in `React.lazy` + `Suspense` |
| New package | `pnpm add @xyflow/react` (MIT, ~200 kB gzipped — justified by bundle note) |
