# Tasks: Visual Workflow Canvas Editor

**Input**: Design documents from `/specs/002-visual-workflow-canvas/`
**Branch**: `002-visual-workflow-canvas`
**Prerequisites**: plan.md ✅ · spec.md ✅ · research.md ✅ · data-model.md ✅ · contracts/ ✅ · quickstart.md ✅

## Format: `[ID] [P?] [Story?] Description`

- **[P]**: Can run in parallel (different files, no dependencies on incomplete tasks)
- **[US1–US5]**: User story label (required in Phase 3+)
- All descriptions include exact file paths

---

## Phase 1: Setup

**Purpose**: Install dependencies and create directory scaffolding before any implementation begins.

- [X] T001 Install `@xyflow/react` dependency in `workflow-builder/` via `pnpm add @xyflow/react` (bundle justification: ~200 kB gzipped, offset by React.lazy on CanvasPage)
- [X] T002 Add `@canvas` path alias in `workflow-builder/vite.config.ts` (`'@canvas': path.resolve(__dirname, 'src/canvas')`) and in `workflow-builder/tsconfig.app.json` (`"@canvas/*": ["src/canvas/*"]`)
- [X] T003 [P] Create source directory stubs: `workflow-builder/src/canvas/nodes/`, `workflow-builder/src/canvas/edges/`, `workflow-builder/src/canvas/hooks/`, `workflow-builder/src/components/CanvasPalette/`, `workflow-builder/src/components/CanvasPropertyPanel/panels/`, `workflow-builder/src/components/CanvasToolbar/`, `workflow-builder/src/components/SchemaPreview/`, `workflow-builder/src/pages/CanvasPage/`
- [X] T004 [P] Create test directory stubs: `workflow-builder/tests/unit/canvas/`, `workflow-builder/tests/unit/components/StepNode/`, `workflow-builder/tests/unit/components/ConditionEdge/`, `workflow-builder/tests/unit/components/CanvasPalette/`, `workflow-builder/tests/unit/components/CanvasPropertyPanel/`, `workflow-builder/tests/unit/components/CanvasToolbar/`, `workflow-builder/tests/unit/components/SchemaPreview/`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Canvas domain types, reducer, transform function, and persistence hook. Every user story depends on this phase.

**⚠️ CRITICAL**: No user story implementation can begin until T005–T010 are complete.

- [X] T005 Define all canvas domain types in `workflow-builder/src/canvas/types.ts`: `CanvasPosition`, `CanvasViewport`, `CanvasNode`, `CanvasEdge`, `CanvasState`, `CanvasHistoryState`, `CanvasExportError`, `CanvasNodeMetadata` discriminated union (`InfoNodeMetadata`, `FormNodeMetadata`, `ConfirmationNodeMetadata`, `ApprovalNodeMetadata`, `UnknownNodeMetadata`), `BUILT_IN_STEP_TYPES`, `createEmptyCanvasState()` — based on `contracts/CanvasTypes.ts`
- [X] T006 Implement `canvasReducer` (13 actions: `ADD_NODE`, `REMOVE_NODE`, `MOVE_NODE`, `UPDATE_NODE`, `SET_INITIAL`, `TOGGLE_TERMINAL`, `ADD_EDGE`, `REMOVE_EDGE`, `UPDATE_EDGE`, `UNDO`, `REDO`, `RESTORE`, `CLEAR`) and `useCanvasHistory` hook with 20-slot past/future arrays in `workflow-builder/src/canvas/hooks/useCanvasHistory.ts` — based on `contracts/CanvasActions.ts` and `data-model.md` State Transitions section
- [X] T007 Implement `hasCycle` DFS utility and `canvasStateToWorkflowSchema` pure function with all 6 validation guards (`NO_NODES`, `MISSING_INITIAL`, `MISSING_TERMINAL`, `DUPLICATE_IDS`, `CYCLE_DETECTED`, `VALIDATION_FAILED`) in `workflow-builder/src/canvas/transform.ts` — based on `data-model.md` Transform section
- [X] T008 Implement `useCanvasPersistence` hook (debounced 300 ms auto-save of `present` state to `localStorage`; restore on mount; `wasRestored: boolean` return flag) in `workflow-builder/src/canvas/hooks/useCanvasPersistence.ts`
- [X] T009 [P] Write unit tests for `canvasStateToWorkflowSchema`: linear 3-step workflow passes, branching workflow maps transitions correctly, cycle detection throws `CanvasExportError('CYCLE_DETECTED')`, missing initial throws `MISSING_INITIAL`, missing terminal throws `MISSING_TERMINAL`, duplicate IDs throws `DUPLICATE_IDS`, metadata passthrough for all 4 step types in `workflow-builder/tests/unit/canvas/transform.test.ts`
- [X] T010 [P] Write unit tests for `canvasReducer` / `useCanvasHistory`: `ADD_NODE` appends, `REMOVE_NODE` cascades edge removal, `SET_INITIAL` clears all others, `TOGGLE_TERMINAL` flips flag, `UNDO`/`REDO` swap stacks, past/future arrays capped at 20 in `workflow-builder/tests/unit/canvas/useCanvasHistory.test.ts`
- [X] T011 Create barrel export files `workflow-builder/src/canvas/nodes/index.ts` and `workflow-builder/src/canvas/edges/index.ts`; run `tsc --noEmit` in `workflow-builder/` to verify canvas domain layer compiles with zero errors

**Checkpoint**: Canvas domain layer is fully typed, tested (≥80% coverage), and compiles. User story implementation now begins.

---

## Phase 3: User Story 1 — Place and Name Step Nodes (Priority: P1) 🎯 MVP

**Goal**: Users can drag step nodes onto a React Flow canvas, rename them, change their type, and delete them. The resulting canvas state maps to a valid `WorkflowSchema`.

**Independent Test**: Open Canvas Editor tab, drag 3 nodes onto canvas, rename each, change step types via property panel, call `canvasStateToWorkflowSchema` (after marking one as start and one as terminal), verify schema has exactly 3 steps with correct `id`, `label`, and `type`.

- [X] T012 [US1] Implement `StepNode` React Flow custom node component: top `Handle` (target/input port), bottom `Handle` (source/output port), step-type `Tag` badge, editable label display (`Typography.Text`), delete `Button` (Tooltip "Delete step"); style border and background using `tokens.ts` color tokens in `workflow-builder/src/canvas/nodes/StepNode.tsx`
- [X] T013 [P] [US1] Implement `CanvasPalette` sidebar: 4 draggable `PaletteCard` items (Info, Form, Confirmation, Approval) using HTML5 `draggable` + `onDragStart` setting `dataTransfer` step type; Ant Design `Card` and `Tag` for each item in `workflow-builder/src/components/CanvasPalette/CanvasPalette.tsx` and `workflow-builder/src/components/CanvasPalette/index.ts`
- [X] T014 [P] [US1] Implement base `CanvasPropertyPanel` (renders when `selectedNode !== null`): Ant Design `Form` with `label` Input, `id` Input (duplicate-ID validation), `type` Select (4 built-in options), `description` Input; `onUpdateNode`, `onDeleteNode`, `onSetInitial`, `onToggleTerminal` callback props in `workflow-builder/src/components/CanvasPropertyPanel/CanvasPropertyPanel.tsx` and `workflow-builder/src/components/CanvasPropertyPanel/index.ts`
- [X] T015 [US1] Implement `CanvasPage` skeleton: `ReactFlow` component with `nodeTypes={{ step: StepNode }}`, `snapToGrid={true}`, `snapGrid={[15,15]}`, `<Background />`, `<Controls />`; `onDrop` handler using `useReactFlow().screenToFlowPosition` → `dispatch(ADD_NODE)`; `onNodesChange` → `dispatch(MOVE_NODE)`; keyboard `Delete` keydown → `dispatch(REMOVE_NODE)` for selected nodes in `workflow-builder/src/pages/CanvasPage/CanvasPage.tsx` and `workflow-builder/src/pages/CanvasPage/index.ts`
- [X] T016 [US1] Add Canvas Editor tab to `workflow-builder/src/App.tsx`: wrap existing `WorkflowPage` and new `CanvasPage` in Ant Design `Tabs`; lazy-load `CanvasPage` via `React.lazy`; add `import '@xyflow/react/dist/style.css'` inside `CanvasPage.tsx` (scoped, not in `global.css`) — FR-017
- [X] T017 [P] [US1] Write unit tests for `StepNode`: renders label text, renders step-type Tag, renders top and bottom Handle elements, fires `onDelete` callback, includes `aria-label` on Handles in `workflow-builder/tests/unit/components/StepNode/StepNode.test.tsx`
- [X] T018 [P] [US1] Write unit tests for `CanvasPalette`: renders 4 step-type cards, drag-start on each card sets correct `dataTransfer` step-type value, cards are accessible (role="listitem") in `workflow-builder/tests/unit/components/CanvasPalette/CanvasPalette.test.tsx`

**Checkpoint**: Canvas Editor tab visible. 4 step types draggable onto canvas. Nodes renameable and deletable via property panel.

---

## Phase 4: User Story 2 — Draw Connections (Arrows) Between Steps (Priority: P2)

**Goal**: Users can draw directed arrows between nodes, optionally label them with conditions, and delete connections. Multiple outgoing arrows from one node create branching.

**Independent Test**: Place 3 nodes (mark one initial + one terminal first), draw arrows node-1 → node-2 and node-2 → node-3, export schema, verify `steps[0].transitions[0].target === 'node-2-id'` and `steps[1].transitions[0].target === 'node-3-id'`.

- [X] T019 [US2] Implement `ConditionEdge` React Flow custom edge: `EdgeLabelRenderer` with a compact Ant Design `Input` for condition label (shows placeholder "condition (optional)"); delete `Button` icon on edge; highlighted border when edge is selected in `workflow-builder/src/canvas/edges/ConditionEdge.tsx` and `workflow-builder/src/canvas/edges/index.ts`
- [X] T020 [US2] Wire `onConnect` handler in `CanvasPage`: self-loop guard (if `params.source === params.target` show `message.error("A step cannot connect to itself.")` and return); valid connections dispatch `ADD_EDGE` with a generated `nanoid()` edge id in `workflow-builder/src/pages/CanvasPage/CanvasPage.tsx`
- [X] T021 [US2] Wire `onEdgesChange` handler in `CanvasPage`: edge `remove` change type dispatches `REMOVE_EDGE`; register `edgeTypes={{ condition: ConditionEdge }}` on `ReactFlow`; condition label edits from `ConditionEdge` dispatch `UPDATE_EDGE` in `workflow-builder/src/pages/CanvasPage/CanvasPage.tsx`
- [X] T022 [US2] Implement live cycle detection in `CanvasPage`: after every `ADD_EDGE` dispatch call `hasCycle(present.nodes, present.edges)`; if cycle detected, store `cycleNodeIds: Set<string>` and pass `hasCycle` flag to affected `StepNode` instances as `data.hasCycle` so they render an Ant Design `Badge` with `status="warning"` in `workflow-builder/src/pages/CanvasPage/CanvasPage.tsx` and `workflow-builder/src/canvas/nodes/StepNode.tsx`
- [X] T023 [P] [US2] Write unit tests for `ConditionEdge`: renders condition label input, input change fires `onUpdateCondition` callback with edgeId and new label, delete button fires `onDelete` callback in `workflow-builder/tests/unit/components/ConditionEdge/ConditionEdge.test.tsx`
- [X] T024 [P] [US2] Extend `transform.test.ts`: self-loop in edges throws `CanvasExportError('CYCLE_DETECTED')`; 2-node branching (A→B, A→C) produces `steps[A].transitions` with 2 entries; `conditionLabel` from edge does not appear as a `condition` function in the emitted `TransitionRule` in `workflow-builder/tests/unit/canvas/transform.test.ts`

**Checkpoint**: Directed arrows work. Branching enabled. Cycle badge visible. Schema transitions correct.

---

## Phase 5: User Story 3 — Mark Initial and Terminal Steps (Priority: P3)

**Goal**: Users designate exactly one Start node and one or more End nodes. Export is blocked with clear error messages until the workflow is structurally valid.

**Independent Test**: Place 3 nodes, right-click node-1 → "Set as Start", toggle Terminal on node-3 via property panel, export schema — verify `schema.initialStep === 'node-1-id'` and `schema.steps[2].terminal === true`.

- [X] T025 [US3] Update `StepNode` to render "Start" Ant Design `Tag` (color from `tokens.colorPrimary`) when `canvasNode.isInitial === true` and "End" `Tag` (color from `tokens.colorSuccess`) when `canvasNode.isTerminal === true` in `workflow-builder/src/canvas/nodes/StepNode.tsx`
- [X] T026 [US3] Add right-click context menu to `StepNode` (Ant Design `Dropdown` with trigger `['contextMenu']`): "Set as Start" menu item dispatches `SET_INITIAL`; reducer invariant already clears `isInitial` on all other nodes in `workflow-builder/src/canvas/nodes/StepNode.tsx`
- [X] T027 [US3] Add "Mark as Terminal" `Switch` control to `CanvasPropertyPanel` base form; wire to `onToggleTerminal` prop callback; display current `isTerminal` value as switch state in `workflow-builder/src/components/CanvasPropertyPanel/CanvasPropertyPanel.tsx`
- [X] T028 [US3] Implement export validation error display in `CanvasPage`: call `canvasStateToWorkflowSchema` in a try/catch on every export attempt; catch `CanvasExportError` and render matching Ant Design `Alert` message (`MISSING_INITIAL` → "Set one step as the starting step before exporting.", `MISSING_TERMINAL` → "Mark at least one step as the end step before exporting.", `CYCLE_DETECTED` → "The workflow contains a circular connection. Remove the cycle before exporting.") in `workflow-builder/src/pages/CanvasPage/CanvasPage.tsx`
- [X] T029 [P] [US3] Extend `StepNode` unit tests: "Start" Tag renders when `isInitial=true`; "End" Tag renders when `isTerminal=true`; no badge renders for regular node; right-click "Set as Start" fires `onSetInitial` callback in `workflow-builder/tests/unit/components/StepNode/StepNode.test.tsx`
- [X] T030 [P] [US3] Extend `CanvasPropertyPanel` unit tests: "Mark as Terminal" Switch present; Switch fires `onToggleTerminal` on change; duplicate ID input shows inline error message in `workflow-builder/tests/unit/components/CanvasPropertyPanel/CanvasPropertyPanel.test.tsx`

**Checkpoint**: Start/End badges visible. Export validation errors shown. `canvasStateToWorkflowSchema` produces structurally valid `WorkflowSchema`.

---

## Phase 6: User Story 4 — Configure Step Metadata via Property Panel (Priority: P4)

**Goal**: Each of the 4 built-in step types has a metadata editor in the property panel. The full round-trip (visual design → metadata config → export → runtime player) succeeds.

**Independent Test**: Select a form-type node, add 2 fields (name, email) via FormPanel, export, load schema in runtime player — form step renders both fields correctly.

- [X] T031 [P] [US4] Implement `InfoPanel` (Ant Design `Form.Item` with `TextArea` for `content` field; auto-fires `onChange` with updated `InfoNodeMetadata` on each change) in `workflow-builder/src/components/CanvasPropertyPanel/panels/InfoPanel.tsx`
- [X] T032 [P] [US4] Implement `FormPanel` (list of `FormFieldDef` rows; each row: `name` Input, `label` Input, `fieldType` Select with 5 options, `required` Checkbox; "Add Field" Button appends empty row; trash Button removes row; fires `onChange` with updated `FormNodeMetadata`) in `workflow-builder/src/components/CanvasPropertyPanel/panels/FormPanel.tsx`
- [X] T033 [P] [US4] Implement `ConfirmationPanel` (list of `ConfirmationSectionDef` rows; each row: `title` Input, `fields` Select (multi, lists field names from all upstream form nodes); "Add Section" Button; fires `onChange` with updated `ConfirmationNodeMetadata`) in `workflow-builder/src/components/CanvasPropertyPanel/panels/ConfirmationPanel.tsx`
- [X] T034 [P] [US4] Implement `ApprovalPanel` (Ant Design `Form.Item` with `Input` for `question` field; fires `onChange` with updated `ApprovalNodeMetadata`) in `workflow-builder/src/components/CanvasPropertyPanel/panels/ApprovalPanel.tsx`
- [X] T035 [US4] Route selected node type to correct metadata panel in `CanvasPropertyPanel`: switch on `selectedNode.type` to render `InfoPanel` / `FormPanel` / `ConfirmationPanel` / `ApprovalPanel`; pass `metadata` and `onChange` wired to `onUpdateNode({ nodeId, patch: { metadata: updated } })`; show "Unknown step type" notice for unregistered types in `workflow-builder/src/components/CanvasPropertyPanel/CanvasPropertyPanel.tsx`
- [X] T036 [P] [US4] Write unit tests for `InfoPanel` and `ApprovalPanel`: renders existing metadata value in input, change event fires `onChange` with updated metadata, empty content renders empty input in `workflow-builder/tests/unit/components/CanvasPropertyPanel/panels/InfoPanel.test.tsx` and `workflow-builder/tests/unit/components/CanvasPropertyPanel/panels/ApprovalPanel.test.tsx`
- [X] T037 [P] [US4] Write unit tests for `FormPanel`: "Add Field" button appends empty row, trash button removes row, `fieldType` Select change updates `onChange` payload, empty fields array renders "No fields" empty state in `workflow-builder/tests/unit/components/CanvasPropertyPanel/panels/FormPanel.test.tsx`
- [X] T038 [US4] Write integration test: construct `CanvasState` with a `form` node having `metadata.fields = [{ name:'name', label:'Full Name', fieldType:'text' }, { name:'email', label:'Email', fieldType:'email' }]`, call `canvasStateToWorkflowSchema`, assert `schema.steps[0].metadata.fields` has 2 entries with correct `name` and `fieldType` in `workflow-builder/tests/integration/canvas-editor.test.tsx`

**Checkpoint**: All 4 step types configurable. Exported schema contains correct metadata. Runtime player renders configured steps.

---

## Phase 7: User Story 5 — Export and Import Schema (Priority: P5)

**Goal**: Users export the designed workflow as JSON (clipboard + file download). Users import an existing `WorkflowSchema` JSON to reconstruct the canvas. "Run Workflow" launches the existing player.

**Independent Test**: Design 3-step workflow, export JSON, clear canvas, import same JSON, verify canvas reconstructs identical nodes and arrows.

- [X] T039 [P] [US5] Implement `exportToJson` utility in `workflow-builder/src/canvas/transform.ts`: call `canvasStateToWorkflowSchema`, serialize to formatted JSON string, copy to clipboard via `navigator.clipboard.writeText`, trigger file download via `Blob` + temporary `<a>` element
- [X] T040 [P] [US5] Implement `importFromJson` utility in `workflow-builder/src/canvas/transform.ts`: parse JSON string (catch `SyntaxError` → throw `CanvasExportError('VALIDATION_FAILED', ...)`), call `validateSchema` (re-throw errors with schema context), reconstruct `CanvasState` from `WorkflowSchema` (each step → `CanvasNode` at auto-positioned coordinates, no edges since `TransitionRule.condition` functions are not reversible to edges in this phase; set `isInitial` from `schema.initialStep`, `isTerminal` from `step.terminal`)
- [X] T041 [US5] Implement `SchemaPreview` collapsible panel: Ant Design `Collapse` panel containing `<pre>` with `Typography.Text code` showing current schema as formatted JSON (or "Invalid — fix errors to preview"); Ant Design `Alert` for each validation error in `workflow-builder/src/components/SchemaPreview/SchemaPreview.tsx` and `workflow-builder/src/components/SchemaPreview/index.ts`
- [X] T042 [US5] Implement `CanvasToolbar` component: Ant Design `Space` with Undo `Button` (disabled when `!canUndo`), Redo `Button` (disabled when `!canRedo`), "Export JSON" `Button` (disabled when `validationErrors.length > 0`), "Import JSON" hidden file `Input` triggered by `Button`, "Run Workflow" `Button` (disabled when no valid schema), "Clear" `Button`; `Badge` showing validation error count in `workflow-builder/src/components/CanvasToolbar/CanvasToolbar.tsx` and `workflow-builder/src/components/CanvasToolbar/index.ts`
- [X] T043 [US5] Wire `CanvasToolbar` into `CanvasPage`: connect undo/redo to `dispatch`; export calls `exportToJson`; import reads file → calls `importFromJson` → `dispatch(RESTORE, reconstructed)`; "Run Workflow" switches Tabs `activeKey` to `'player'` and passes schema via shared `useState` in `workflow-builder/src/App.tsx` in `workflow-builder/src/pages/CanvasPage/CanvasPage.tsx` and `workflow-builder/src/App.tsx`
- [X] T044 [P] [US5] Write unit tests for `CanvasToolbar`: Undo Button has `disabled` when `canUndo=false`, Export Button `disabled` when errors exist, Import file input fires `onImportJson` with file text content, Run Workflow `disabled` when `currentSchema=null` in `workflow-builder/tests/unit/components/CanvasToolbar/CanvasToolbar.test.tsx`
- [X] T045 [P] [US5] Write unit tests for `SchemaPreview`: renders formatted JSON string, shows expandable Collapse panel, renders Ant Design Alert for each error in `validationErrors`, renders "Invalid" notice when `schema=null` in `workflow-builder/tests/unit/components/SchemaPreview/SchemaPreview.test.tsx`
- [X] T046 [US5] Write integration test for export/import round-trip: construct `CanvasState` (3 nodes, 2 edges, valid initial + terminal), call `canvasStateToWorkflowSchema` → JSON → `importFromJson`, assert reconstructed state has 3 nodes with matching `id`, `label`, `type`, `isInitial`, `isTerminal` in `workflow-builder/tests/integration/canvas-editor.test.tsx`

**Checkpoint**: Full JSON export (clipboard + file) and import working. "Run Workflow" passes schema to player. SchemaPreview shows live JSON.

---

## Final Phase: Polish & Cross-Cutting Concerns

**Purpose**: localStorage persistence, accessibility, unknown-type indicator, E2E coverage, and final CI gate verification.

- [X] T047 Wire `useCanvasPersistence` in `CanvasPage`: on mount, check `wasRestored`; if `true`, dispatch `RESTORE` with saved state and show Ant Design `message.success("Previous canvas session restored.")` toast; auto-save `present` state on every dispatch (300 ms debounce) in `workflow-builder/src/pages/CanvasPage/CanvasPage.tsx`
- [X] T048 [P] Add WCAG 2.1 AA accessibility: `aria-label` on all `StepNode` `Handle` components ("Input port for {label}", "Output port for {label}"), `aria-label` on `ConditionEdge` delete button ("Delete connection"), `aria-label` on all `CanvasPropertyPanel` form controls; verify `axe-core` reports zero violations in `workflow-builder/src/canvas/nodes/StepNode.tsx` and `workflow-builder/src/canvas/edges/ConditionEdge.tsx`
- [X] T049 [P] Add "Unknown Type" visual indicator on `StepNode`: when `!BUILT_IN_STEP_TYPES.includes(node.type as BuiltInStepType)`, render an Ant Design `Tag` with `color="warning"` and text "Unknown Type" above the regular type badge in `workflow-builder/src/canvas/nodes/StepNode.tsx`
- [ ] T050 Write Playwright E2E test: navigate to Canvas Editor tab → drag "Form" node onto canvas → drag "Approval" node → draw arrow between them → right-click Form node → "Set as Start" → toggle Terminal on Approval node → click "Export JSON" → assert Ant Design success toast appears → click "Clear" → click import and provide exported JSON → assert 2 nodes rendered on canvas → click "Run Workflow" → assert player tab shows Form step in `workflow-builder/tests/e2e/canvas-workflow.spec.ts`
- [X] T051 [P] Run `tsc --noEmit` in `workflow-builder/` and resolve any remaining TypeScript strict-mode errors across all new files in `src/canvas/`, `src/components/Canvas*/`, and `src/pages/CanvasPage/`
- [X] T052 [P] Run `vitest run --coverage` in `workflow-builder/` and verify line + branch coverage ≥ 80% for all files in `src/canvas/` (`types.ts`, `transform.ts`, `hooks/`), `src/canvas/nodes/StepNode.tsx`, `src/canvas/edges/ConditionEdge.tsx`, and all new components

---

## Dependencies

```
Phase 1 (Setup)
  └── Phase 2 (Foundational: T005→T006→T007, T008, T009||T010, T011)
        ├── Phase 3 US1 (T012→T015, T013||T014||T015, T016, T017||T018)
        │     ├── Phase 4 US2 (T019→T020→T021→T022, T023||T024)
        │     │     └── Phase 5 US3 (T025→T026, T027, T028, T029||T030)
        │     │           └── Phase 6 US4 (T031||T032||T033||T034→T035→T036, T037||T038)
        │     │                 └── Phase 7 US5 (T039||T040→T041→T042→T043, T044||T045||T046)
        │     │                       └── Final Phase (T047→T048||T049, T050, T051||T052)
        └── T009, T010 (tests run after domain layer complete)
```

**User Story Independence**:
- US1 can be demoed independently (node placement, naming, deletion).
- US2 builds on US1 (requires nodes to draw edges between).
- US3 builds on US1+US2 (requires nodes + edges to validate a complete workflow).
- US4 builds on US1 (only requires a selected node, no edges needed).
- US5 builds on US1+US3 (requires a complete, valid workflow to export).

## Parallel Execution

Within each user story phase, tasks tagged **[P]** can run simultaneously:

**Phase 2**: T009 and T010 can run in parallel after T005–T008 complete.  
**Phase 3**: T013, T014, T017, T018 can all run in parallel after T012 is done.  
**Phase 4 US2**: T023 and T024 can run in parallel.  
**Phase 5 US3**: T029 and T030 can run in parallel.  
**Phase 6 US4**: T031, T032, T033, T034 can run in parallel; T036 and T037 can run in parallel.  
**Phase 7 US5**: T039, T040 can run in parallel; T044, T045, T046 can run in parallel.  
**Final**: T048, T049, T051, T052 can run in parallel.

## Implementation Strategy

**MVP Scope** (US1 only — T001–T018): A working canvas page where the user can drag nodes, rename them, and delete them. The canvas produces a valid `WorkflowSchema` (with manually set initial/terminal) via the transform function.

**Increment 1** (US1+US2 — add T019–T024): Arrows between nodes. Branching workflows. Cycle detection.

**Increment 2** (US1+US2+US3 — add T025–T030): Start/End designation. Export validation. Structurally valid schema export.

**Increment 3** (US1–US4 — add T031–T038): Full metadata editing for all 4 step types. Complete round-trip to runtime player.

**Full Release** (US1–US5 + Polish — T039–T052): Export/import, toolbar, schema preview, localStorage persistence, accessibility, E2E tests.

## Task Summary

| Phase | Tasks | User Story | Parallelizable |
|-------|-------|------------|----------------|
| Phase 1: Setup | T001–T004 | — | T003, T004 |
| Phase 2: Foundational | T005–T011 | — | T009, T010 |
| Phase 3: Place Nodes | T012–T018 | US1 | T013, T014, T017, T018 |
| Phase 4: Connections | T019–T024 | US2 | T023, T024 |
| Phase 5: Start/End | T025–T030 | US3 | T029, T030 |
| Phase 6: Metadata | T031–T038 | US4 | T031–T034, T036, T037 |
| Phase 7: Export/Import | T039–T046 | US5 | T039, T040, T044, T045, T046 |
| Final: Polish | T047–T052 | — | T048, T049, T051, T052 |
| **Total** | **52 tasks** | | **26 parallelizable** |
