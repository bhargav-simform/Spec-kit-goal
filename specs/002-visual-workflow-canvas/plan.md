# Implementation Plan: Visual Workflow Canvas Editor

**Branch**: `002-visual-workflow-canvas` | **Date**: 2026-03-23 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `/specs/002-visual-workflow-canvas/spec.md`

## Summary

Add a visual, canvas-based workflow editor to the existing Config-Driven Workflow Builder. Users place step nodes (boxes) and draw directed connections (arrows) to design workflows graphically without writing JSON. The canvas produces a `WorkflowSchema` consumed directly by the existing runtime renderer.

**Technical approach**: React Flow v12 (`@xyflow/react`) provides node/edge rendering, drag-to-connect, pan/zoom, and snap-to-grid. Canvas state is managed via React Flow's built-in hooks; an app-level `useCanvasHistory` hook implements 20-slot undo/redo. Schema export transforms `CanvasState → WorkflowSchema` through a pure function, reusing the existing `validateSchema`. Condition labels on arrows are stored as strings (no executable functions in this phase).

---

## Technical Context

**Language/Version**: TypeScript 5.7 / React 19  
**Primary Dependencies**: React Flow v12 (`@xyflow/react`), React 19, Vite 6, Ant Design 5, Tailwind CSS v4, XState v5 (existing)  
**Storage**: `localStorage` for canvas state auto-save/restore  
**Testing**: Vitest + Testing Library (unit/integration), Playwright (E2E)  
**Target Platform**: Web browser (SPA), desktop-first (≥ 1024 px)  
**Project Type**: Web application (SPA — single React project in `workflow-builder/`)  
**Performance Goals**: 60 fps canvas interactions; < 500 ms "Run Workflow" launch; canvas restore from localStorage ≤ 1 s  
**Constraints**: Desktop-only (≥ 1024 px width); no real-time collaboration; no mobile/touch; offline-capable (no server)  
**Scale/Scope**: ~20 canvas nodes per session; single-page SPA; no external backend calls

---

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| # | Gate | Status | Notes |
|---|------|--------|-------|
| I | TypeScript strict: true, no any without justification | **PASS** | `tsconfig.json` already has `strict: true`, `noImplicitAny: true` |
| I | ESLint + Prettier zero-warnings | **PASS** | Existing config; all new files must comply |
| I | Separation of concerns: UI / logic / data in distinct modules | **PASS** | Canvas state, schema transform, and component files are in separate directories |
| II | ≥ 80% line + branch coverage; unit + integration + E2E tests | **VERIFY IN PHASE 1** | Canvas components require unit tests, canvas→schema transform requires integration tests, E2E required for export/import/run flows |
| III | All UI from shared component library (Ant Design 5) | **PASS with NOTE** | Custom canvas nodes are required (not available in Ant Design); these extend the design token system and use Ant Design inside the node body — justified by the domain requirement |
| III | WCAG 2.1 AA accessibility | **VERIFY IN PHASE 1** | React Flow nodes must include `aria-label`; keyboard navigation for property panel required |
| IV | Route-level code splitting with React.lazy | **REQUIRED** | `CanvasPage` must be lazy-loaded via `React.lazy` (canvas library ~200 kB gzipped) |
| IV | Bundle size budget comment for new dependency | **REQUIRED** | `@xyflow/react` ~200 kB gzipped — justify in PR; implement lazy-load to offset startup impact |
| V | Latest stable major version of React | **PASS** | Already on React 19 |
| VI | No .js/.jsx files in src/ | **PASS** | Enforce for all new canvas source files |
| VI | CI gates: tsc, eslint, prettier, test coverage, bundle size | **PASS** | Existing pipeline covers these |

**Constitution Exception (Gate III — custom canvas nodes)**: Canvas node UI cannot be sourced from Ant Design 5 primitives because React Flow requires custom React components as node renderers. Each custom node uses Ant Design tokens (color, spacing, typography) and embeds Ant Design elements (Tag, Typography). This is the minimum deviation required by the domain.

---

## Project Structure

### Documentation (this feature)

```text
specs/002-visual-workflow-canvas/
├── plan.md              # This file
├── research.md          # Phase 0 output — library selection, patterns
├── data-model.md        # Phase 1 output — CanvasNode, CanvasEdge, CanvasState types
├── quickstart.md        # Phase 1 output — developer setup guide
├── contracts/           # Phase 1 output — TypeScript interface contracts
│   ├── CanvasTypes.ts
│   ├── CanvasComponentProps.ts
│   └── CanvasActions.ts
└── tasks.md             # Phase 2 output (/speckit.tasks — NOT created by /speckit.plan)
```

### Source Code (workflow-builder/)

```text
workflow-builder/src/
├── canvas/                          # NEW — all canvas editor domain logic
│   ├── types.ts                     # CanvasNode, CanvasEdge, CanvasState interfaces
│   ├── transform.ts                 # canvasStateToWorkflowSchema() pure function
│   ├── hooks/
│   │   ├── useCanvasHistory.ts      # 20-slot undo/redo hook
│   │   └── useCanvasPersistence.ts  # localStorage auto-save/restore hook
│   ├── nodes/                       # React Flow custom node components
│   │   ├── StepNode.tsx             # Generic node (label, type badge, port handles)
│   │   └── index.ts
│   └── edges/                       # React Flow custom edge components
│       ├── ConditionEdge.tsx        # Arrow with optional condition label
│       └── index.ts
├── components/
│   ├── [existing components unchanged]
│   ├── CanvasPalette/               # NEW — draggable step-type palette sidebar
│   │   ├── CanvasPalette.tsx
│   │   └── index.ts
│   ├── CanvasPropertyPanel/         # NEW — right-side panel for selected node editing
│   │   ├── CanvasPropertyPanel.tsx
│   │   ├── panels/
│   │   │   ├── InfoPanel.tsx
│   │   │   ├── FormPanel.tsx
│   │   │   ├── ConfirmationPanel.tsx
│   │   │   └── ApprovalPanel.tsx
│   │   └── index.ts
│   ├── CanvasToolbar/               # NEW — export/import/undo/redo/run toolbar
│   │   ├── CanvasToolbar.tsx
│   │   └── index.ts
│   └── SchemaPreview/               # NEW — live JSON preview panel (collapsible)
│       ├── SchemaPreview.tsx
│       └── index.ts
├── pages/
│   ├── [existing WorkflowPage unchanged]
│   └── CanvasPage/                  # NEW — top-level canvas editor page
│       ├── CanvasPage.tsx
│       └── index.ts
└── App.tsx                          # MODIFIED — add route/tab for CanvasPage

workflow-builder/tests/
├── unit/
│   ├── canvas/
│   │   ├── transform.test.ts        # canvasStateToWorkflowSchema() unit tests
│   │   └── useCanvasHistory.test.ts # undo/redo hook unit tests
│   └── components/
│       ├── CanvasPalette/
│       ├── CanvasPropertyPanel/
│       └── CanvasToolbar/
├── integration/
│   └── canvas-editor.test.tsx       # Full editor: place nodes, draw edges, export
└── e2e/
    └── canvas-workflow.spec.ts      # E2E: place nodes → connect → mark start/end → export → run
```

**Structure Decision**: Single React SPA project (`workflow-builder/`). All new canvas domain logic is isolated under `src/canvas/` to keep a clean separation from existing workflow runtime code. The existing `src/workflow/` tree is untouched; `src/canvas/transform.ts` bridges the two domains by converting `CanvasState` to `WorkflowSchema`.

---

## Complexity Tracking

> **Constitution Exception logged**: Custom canvas node components (Gate III — UX Consistency) are necessary because React Flow requires React components as node renderers and Ant Design 5 does not provide a canvas-node primitive. All custom nodes consume Ant Design tokens and embed Ant Design elements to maintain visual consistency. Exception is bounded to the `src/canvas/nodes/` and `src/canvas/edges/` directories.

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| [e.g., 4th project] | [current need] | [why 3 projects insufficient] |
| [e.g., Repository pattern] | [specific problem] | [why direct DB access insufficient] |
