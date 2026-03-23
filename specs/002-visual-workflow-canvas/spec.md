# Feature Specification: Visual Workflow Canvas Editor

**Feature Branch**: `002-visual-workflow-canvas`
**Created**: 2026-03-23
**Status**: Draft
**Input**: User description: "Visual workflow builder where users can drag and drop boxes and connect them with arrows to create workflows graphically"

---

## Overview

This feature adds a visual, canvas-based workflow editor to the existing Config-Driven Workflow Builder. Users design workflows by placing step nodes (boxes) on a canvas and drawing directional connections (arrows) between them — instead of hand-writing JSON schemas. The visual editor produces the same `WorkflowSchema` that powers the existing runtime renderer, so a workflow designed visually can be immediately played back in the existing step-by-step UI.

---

## User Scenarios & Testing *(mandatory)*

### User Story 1 — Place and Name Step Nodes (Priority: P1)

A workflow designer opens the canvas editor and creates step nodes by dragging them from a palette onto the canvas. Each node represents one workflow step. The designer sets the step's label, type (info, form, confirmation, approval), and a unique ID. Nodes can be moved, selected, and deleted freely.

**Why this priority**: This is the most atomic unit of workflow design. Without nodes, no workflow can be built. An MVP with just this story delivers a working whiteboard for step planning.

**Independent Test**: Open the canvas editor, drag 3 nodes onto the canvas, rename each one, change step types via the property panel, then verify the resulting schema contains exactly those 3 steps with correct labels and types.

**Acceptance Scenarios**:

1. **Given** the canvas editor is open, **When** the user drags a step type from the palette onto the canvas, **Then** a new node appears at the drop position with a default label and the chosen step type.
2. **Given** a node exists on the canvas, **When** the user clicks it and edits the label in the property panel, **Then** the node's display name updates immediately.
3. **Given** a node exists on the canvas, **When** the user presses Delete or clicks the trash icon, **Then** the node is removed along with any attached connections.
4. **Given** multiple nodes on the canvas, **When** the user drags a node, **Then** it repositions smoothly without affecting other nodes.
5. **Given** a node exists on the canvas, **When** the user attempts to give it a duplicate ID, **Then** the editor shows a validation error and rejects the change.

---

### User Story 2 — Draw Connections (Arrows) Between Steps (Priority: P2)

The designer draws directed arrows from one step node's output port to another step node's input port, defining the transition path. A connection can optionally carry a condition label (e.g., `role === 'admin'`). Multiple outgoing connections from one node create branching paths. Connections can be deleted by clicking them.

**Why this priority**: Connections are what make a workflow — without them, you have isolated steps but no flow. This story is independently testable on top of US1 and produces a fully navigable linear workflow.

**Independent Test**: Place 3 nodes, draw arrows from node 1 to node 2 and node 2 to node 3, export the schema, and verify the `transitions` array in each step reflects the drawn edges in declaration order.

**Acceptance Scenarios**:

1. **Given** two nodes exist, **When** the user drags from one node's output port to another node's input port, **Then** a directed arrow appears connecting the two nodes.
2. **Given** an arrow exists, **When** the user clicks the arrow, **Then** it becomes selected (highlighted) and shows a delete option.
3. **Given** a selected arrow, **When** the user deletes it, **Then** the connection is removed and the source node's transitions are updated.
4. **Given** a node with one outgoing arrow, **When** the user draws a second outgoing arrow to a different node, **Then** both arrows exist and the node now has two transition entries (branching).
5. **Given** an arrow between two nodes, **When** the user enters a condition expression on the arrow, **Then** the transition in the schema gains a readable condition label.
6. **Given** a node is deleted that has incoming or outgoing arrows, **When** deletion is confirmed, **Then** all attached arrows are also removed.

---

### User Story 3 — Mark the Initial Step and Terminal Steps (Priority: P3)

The designer designates exactly one node as the starting step (marked visually with a "Start" badge) and one or more nodes as terminal steps (marked with an "End" badge). The canvas validates that the workflow has exactly one start and at least one terminal before allowing export.

**Why this priority**: A valid `WorkflowSchema` requires `initialStep` and at least one terminal step. This story closes the gap between a visual diagram and a runnable schema.

**Independent Test**: Place 3 nodes, mark node 1 as Start and node 3 as End, export schema — verify `initialStep === 'node-1-id'` and `node-3.terminal === true`.

**Acceptance Scenarios**:

1. **Given** a node exists, **When** the user right-clicks it and selects "Set as Start", **Then** the node displays a "Start" badge and no other node can be start simultaneously.
2. **Given** a node exists, **When** the user toggles "Terminal" in the property panel, **Then** the node displays an "End" badge and `terminal: true` is set.
3. **Given** no start node is set, **When** the user tries to export, **Then** the editor shows an error: "Set one step as the starting step before exporting."
4. **Given** no terminal node exists, **When** the user tries to export, **Then** the editor shows an error: "Mark at least one step as the end step before exporting."
5. **Given** a valid start and terminal node are set, **When** the user exports, **Then** the download/copy succeeds with a fully valid schema.

---

### User Story 4 — Configure Step Metadata via Property Panel (Priority: P4)

When a node is selected, a side panel allows the designer to configure the step's full metadata: for form steps, add/remove fields; for info steps, set content text; for confirmation steps, define review sections; for approval steps, set the question. This makes the visual editor feature-complete for all 4 built-in step types.

**Why this priority**: Without metadata, the schema is structurally valid but the runtime renderer shows empty or misconfigured steps. This story completes the round-trip between visual design and step execution.

**Independent Test**: Select a form-type node, add two fields (name, email) via the panel, export, run the schema in the existing runtime player — verify the form step renders both fields correctly.

**Acceptance Scenarios**:

1. **Given** a form node is selected, **When** the user adds a field with name, label, and type in the panel, **Then** the field appears in the panel list and is included in the exported `metadata.fields`.
2. **Given** an info node is selected, **When** the user types content text in the panel, **Then** `metadata.content` is populated in the exported schema.
3. **Given** a confirmation node is selected, **When** the user defines a review section with field references, **Then** the section is reflected in `metadata.sections`.
4. **Given** a completed workflow design, **When** the user clicks "Run Workflow", **Then** the existing `WorkflowProvider` and `WorkflowRenderer` renders the workflow starting from the designated start step.

---

### User Story 5 — Export and Import Schema (Priority: P5)

The designer can copy the generated JSON schema to the clipboard or download it as a `.json` file. They can also import an existing `WorkflowSchema` JSON to re-open and edit a previously built workflow visually.

**Why this priority**: Export/import closes the authoring loop — users can save their work, share schemas with developers, and iterate. Without this, the visual editor has no persistence story.

**Independent Test**: Design a 3-step workflow, export JSON, clear the canvas, import the same JSON, verify the canvas reconstructs the same nodes and arrows.

**Acceptance Scenarios**:

1. **Given** a valid workflow is designed, **When** the user clicks "Export JSON", **Then** the schema is copied to clipboard and/or downloaded as a `.json` file.
2. **Given** the canvas is empty, **When** the user imports a valid `WorkflowSchema` JSON, **Then** nodes and arrows are reconstructed matching the schema.
3. **Given** the user tries to import invalid JSON, **When** import is triggered, **Then** the editor shows a validation error listing the exact problem (reuses existing `validateSchema`).
4. **Given** a designed workflow, **When** the user clicks "Run in Player", **Then** the workflow schema is passed directly to the existing `WorkflowProvider` and the step-by-step player opens.

---

### Edge Cases

- What happens when the user draws a circular connection (A → B → A)? Show a non-blocking cycle warning badge on the affected nodes; block export until the cycle is resolved.
- What happens when the canvas has 0 nodes on export? Show inline error: "Add at least one step to create a workflow."
- What happens when the user moves a node over another node? Snap both to a grid to prevent full overlap.
- What happens with very long label text on a node? Truncate with ellipsis in the node box; show full text in the property panel.
- What happens if the user closes the browser with unsaved canvas state? Auto-save canvas to `localStorage`; restore on re-open with a toast notification.
- What happens when importing a schema with a step type that has no registered component? Show a visual "Unknown Type" indicator on that node but still import successfully.

---

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The system MUST provide a dedicated canvas editor page accessible from the main app navigation.
- **FR-002**: The system MUST provide a draggable palette containing the 4 built-in step types: info, form, confirmation, approval.
- **FR-003**: Users MUST be able to drag step types from the palette and drop them onto the canvas to create nodes.
- **FR-004**: Each canvas node MUST display the step label, step type badge, and visual port handles (connection anchors) for drawing arrows.
- **FR-005**: Users MUST be able to draw directed arrows by dragging from a source node's output port to a target node's input port.
- **FR-006**: Each arrow MUST support an optional condition label that maps to a `TransitionRule` in the schema.
- **FR-007**: The system MUST prevent self-loops (a node connected to itself) and show a clear inline error.
- **FR-008**: Users MUST be able to designate exactly one node as the initial step and one or more nodes as terminal steps.
- **FR-009**: The canvas MUST visually distinguish the start node (e.g., green accent), terminal nodes (e.g., red accent), and regular nodes.
- **FR-010**: Users MUST be able to select a node and edit its full properties (label, type, metadata) in a side panel without leaving the canvas.
- **FR-011**: The system MUST generate and display a live `WorkflowSchema` preview as the user builds; validation errors (cycle, missing start, missing terminal) MUST be shown as non-blocking badges.
- **FR-012**: Users MUST be able to export the designed schema as JSON (clipboard copy and file download).
- **FR-013**: Users MUST be able to import an existing `WorkflowSchema` JSON to reconstruct and re-edit it visually; the existing `validateSchema` function MUST be used before import completes.
- **FR-014**: The system MUST provide undo and redo operations covering at least the last 20 actions (node add/move/delete, connection add/delete).
- **FR-015**: Canvas state MUST be auto-saved to `localStorage` and restored automatically on re-open.
- **FR-016**: Users MUST be able to click "Run Workflow" to pass the current schema to the existing `WorkflowProvider` runtime without manual JSON handling.
- **FR-017**: The canvas editor MUST be reachable from the existing app via a navigation control (tab, sidebar, or header button).

### Key Entities

- **CanvasNode**: Visual representation of a `StepDefinition`. Key attributes: `id`, `type`, `label`, `position (x, y)`, `metadata`, `isInitial` (boolean), `isTerminal` (boolean).
- **CanvasEdge**: A directed connection between two nodes. Key attributes: `id`, `sourceNodeId`, `targetNodeId`, `conditionLabel` (optional string).
- **CanvasState**: Complete editor state. Contains `nodes[]`, `edges[]`, `viewport (pan offset + zoom level)`, `schemaId`.
- **WorkflowSchema** (existing): The runtime-ready output produced by the canvas editor; consumed directly by the existing `WorkflowProvider`.

---

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A user can design a 5-step branching workflow from scratch (zero JSON editing) in under 5 minutes.
- **SC-002**: The exported `WorkflowSchema` passes `validateSchema` without errors 100% of the time for valid visual designs.
- **SC-003**: Importing any valid `WorkflowSchema` JSON reconstructs the canvas faithfully — all nodes, edges, and metadata preserved with no data loss.
- **SC-004**: Undo/redo covers at least the last 20 operations without data loss.
- **SC-005**: Canvas state is restored from `localStorage` within 1 second of page load when a previous session exists.
- **SC-006**: Clicking "Run Workflow" launches the existing player with the designed schema in under 500 ms from click.
- **SC-007**: The full round-trip (design → export → import → run) succeeds for all 4 built-in step types without any manual JSON editing.
- **SC-008**: The canvas editor renders correctly and is fully usable on screen widths of 1024 px and above.

### Assumptions

- The project already has the 4 built-in step types (info, form, confirmation, approval) implemented; the canvas editor reuses those type definitions.
- The existing `validateSchema` function is reused for export validation and import validation without modification.
- The existing `WorkflowProvider` and runtime player require no changes to accept schemas produced by the visual editor.
- Condition expressions on arrows are stored as string labels in this phase; converting them to executable JavaScript functions is a future concern.
- The canvas editor is desktop-first (screen width ≥ 1024 px); mobile/touch support is out of scope.
- Collaborative real-time multi-user editing is out of scope for this specification.
