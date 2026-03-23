# Quickstart: Visual Workflow Canvas Editor

**Feature**: `002-visual-workflow-canvas`  
**Phase**: 1 — Developer Setup  
**Date**: 2026-03-23  
**Branch**: `002-visual-workflow-canvas`

---

## Prerequisites

- Node.js ≥ 20  
- pnpm ≥ 9  
- The existing app (`workflow-builder/`) building cleanly on `main`

---

## Step 1 — Install the Canvas Library

From the `workflow-builder/` directory:

```bash
cd workflow-builder
pnpm add @xyflow/react
```

**Bundle justification** (required by Constitution Gate IV):  
`@xyflow/react` adds approximately 200 kB gzipped. This cost is fully offset by lazy-loading `CanvasPage` via `React.lazy` — the library chunk is never downloaded until the user navigates to the canvas editor. The library eliminates weeks of custom drag-to-connect, viewport management, and edge routing code.

---

## Step 2 — Add Path Aliases

Open `workflow-builder/vite.config.ts` and add the `@canvas` alias alongside the existing `@workflow` and `@components` aliases:

```typescript
// vite.config.ts — add inside resolve.alias
'@canvas': path.resolve(__dirname, 'src/canvas'),
```

Open `workflow-builder/tsconfig.app.json` and add to `compilerOptions.paths`:

```json
"@canvas/*": ["src/canvas/*"]
```

---

## Step 3 — Create the `src/canvas/` Directory Structure

```bash
mkdir -p workflow-builder/src/canvas/nodes
mkdir -p workflow-builder/src/canvas/edges
mkdir -p workflow-builder/src/canvas/hooks
```

Create the following files (stubs, replace with full implementations from tasks.md):

```
workflow-builder/src/canvas/
├── types.ts              ← Copy from specs/002-visual-workflow-canvas/contracts/CanvasTypes.ts
├── transform.ts          ← Pure function: CanvasState → WorkflowSchema (see data-model.md)
├── hooks/
│   ├── useCanvasHistory.ts   ← useReducer-based undo/redo hook
│   └── useCanvasPersistence.ts ← localStorage auto-save/restore hook
├── nodes/
│   ├── StepNode.tsx      ← React Flow custom node
│   └── index.ts
└── edges/
    ├── ConditionEdge.tsx ← React Flow custom edge with inline label
    └── index.ts
```

---

## Step 4 — Create New Components

```bash
mkdir -p workflow-builder/src/components/CanvasPalette
mkdir -p workflow-builder/src/components/CanvasPropertyPanel/panels
mkdir -p workflow-builder/src/components/CanvasToolbar
mkdir -p workflow-builder/src/components/SchemaPreview
mkdir -p workflow-builder/src/pages/CanvasPage
```

Each component directory needs a `ComponentName.tsx` and an `index.ts` barrel file.

---

## Step 5 — Register the `CanvasPage` Route

The existing `App.tsx` renders `WorkflowPage` as the sole page. Add a tab switcher to give access to the new `CanvasPage`:

```tsx
// workflow-builder/src/App.tsx — updated
import { StyleProvider } from '@ant-design/cssinjs';
import { ConfigProvider, Tabs } from 'antd';
import { Suspense, lazy } from 'react';
import antdTheme from './styles/tokens';
import './styles/global.css';

const WorkflowPage = lazy(() => import('./pages/WorkflowPage'));
const CanvasPage   = lazy(() => import('./pages/CanvasPage'));   // NEW

const LOADING = <div className="flex h-screen items-center justify-center">Loading…</div>;

export default function App() {
  return (
    <StyleProvider hashPriority="high">
      <ConfigProvider theme={antdTheme}>
        <Suspense fallback={LOADING}>
          <Tabs
            defaultActiveKey="player"
            style={{ padding: '16px 24px 0' }}
            items={[
              { key: 'player', label: 'Workflow Player', children: <WorkflowPage /> },
              { key: 'canvas', label: 'Canvas Editor',   children: <CanvasPage /> },
            ]}
          />
        </Suspense>
      </ConfigProvider>
    </StyleProvider>
  );
}
```

> **Note**: The `Tabs` wrapper keeps `WorkflowPage` mounted at all times so existing tests and the workflow runtime are unaffected. `CanvasPage` only mounts when the "Canvas Editor" tab is active.

---

## Step 6 — Import React Flow CSS

React Flow requires its base CSS for viewport, handles, and edge rendering. Add the import at the top of `CanvasPage.tsx` (NOT in `global.css` — scope it to the canvas page):

```tsx
import '@xyflow/react/dist/style.css';
```

---

## Step 7 — Run Tests

```bash
cd workflow-builder

# Type-check everything (must pass - Constitution Gate VI)
pnpm tsc --noEmit

# Unit tests (must maintain ≥80% coverage)
pnpm test

# E2E tests (Playwright)
pnpm exec playwright test
```

---

## Step 8 — Verify the Dev Server

```bash
pnpm dev
```

Open http://localhost:5173. You should see two tabs: **Workflow Player** (existing) and **Canvas Editor** (new). The canvas editor tab shows the React Flow canvas with a step palette on the left.

---

## Key Files Reference

| File | Purpose |
|------|---------|
| `src/canvas/types.ts` | All canvas domain types (`CanvasNode`, `CanvasEdge`, `CanvasState`) |
| `src/canvas/transform.ts` | Pure function: `canvasStateToWorkflowSchema()` |
| `src/canvas/hooks/useCanvasHistory.ts` | 20-slot undo/redo hook |
| `src/canvas/hooks/useCanvasPersistence.ts` | localStorage auto-save/restore |
| `src/canvas/nodes/StepNode.tsx` | React Flow custom node (Ant Design + design tokens) |
| `src/canvas/edges/ConditionEdge.tsx` | React Flow custom edge with condition label |
| `src/components/CanvasPalette/` | Draggable palette sidebar |
| `src/components/CanvasPropertyPanel/` | Node property editor panel |
| `src/components/CanvasToolbar/` | Export / import / undo / redo / run toolbar |
| `src/components/SchemaPreview/` | Live JSON preview of the derived schema |
| `src/pages/CanvasPage/CanvasPage.tsx` | Top-level canvas page (lazy-loaded) |

---

## New Test Directories

```
workflow-builder/tests/
├── unit/canvas/
│   ├── transform.test.ts          ← Pure function unit tests (no React)
│   └── useCanvasHistory.test.ts   ← Hook unit tests (renderHook)
├── unit/components/
│   ├── CanvasPalette/
│   ├── CanvasPropertyPanel/
│   └── CanvasToolbar/
├── integration/
│   └── canvas-editor.test.tsx     ← Multi-component flow tests
└── e2e/
    └── canvas-workflow.spec.ts    ← Playwright E2E: full design → export → run flow
```

---

## Useful React Flow Concepts

| Concept | How It's Used |
|---------|---------------|
| `useNodesState` / `useEdgesState` | Manage React Flow's internal node/edge display state |
| `onNodesChange` | Sync node position changes from React Flow → `dispatch(MOVE_NODE)` |
| `onEdgesChange` | Sync edge deletions from React Flow → `dispatch(REMOVE_EDGE)` |
| `onConnect` | Handle new connections → `dispatch(ADD_EDGE)` after self-loop validation |
| `useReactFlow()` | Access `screenToFlowPosition()` for palette drop-to-canvas coordinates |
| `nodeTypes` prop | Register `{ step: StepNode }` as the custom node type |
| `edgeTypes` prop | Register `{ condition: ConditionEdge }` as the custom edge type |
| `snapToGrid` + `snapGrid` | `snapToGrid={true}` `snapGrid={[15, 15]}` for grid snapping |
| `<Background>` | Built-in dot/grid background pattern |
| `<Controls>` | Built-in zoom in / zoom out / fit-view controls |
| `<MiniMap>` | Optional overview minimap (consider for many-node diagrams) |
