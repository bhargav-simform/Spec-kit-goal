/**
 * CanvasComponentProps.ts
 *
 * TypeScript prop interfaces for all new canvas editor components.
 * Acts as a stable API contract between parent and child components.
 *
 * See: specs/002-visual-workflow-canvas/plan.md (Project Structure)
 */

import type {
  CanvasNode,
  CanvasEdge,
  CanvasState,
  CanvasNodeMetadata,
  CanvasHistoryState,
} from './CanvasTypes';
import type { WorkflowSchema } from '../../../workflow-builder/src/workflow/types';

// ── StepNode (React Flow custom node component) ───────────────────────────────

/** Props injected by React Flow into every custom node component. */
export interface StepNodeData {
  /** The canvas node domain object backing this visual node. */
  readonly canvasNode: CanvasNode;
  /** Whether this node is currently selected in the canvas. */
  readonly isSelected: boolean;
  /** Callback triggered when the user clicks delete on this node. */
  readonly onDelete: (nodeId: string) => void;
  /** Callback triggered when Start badge is clicked. */
  readonly onSetInitial: (nodeId: string) => void;
  /** Callback triggered when End badge is toggled. */
  readonly onToggleTerminal: (nodeId: string) => void;
}

// ── ConditionEdge (React Flow custom edge component) ──────────────────────────

/** Props injected by React Flow into every custom edge component. */
export interface ConditionEdgeData {
  /** The canvas edge domain object backing this visual edge. */
  readonly canvasEdge: CanvasEdge;
  /** Callback triggered when the condition label is edited inline. */
  readonly onUpdateCondition: (edgeId: string, label: string) => void;
  /** Callback triggered when the user deletes this edge. */
  readonly onDelete: (edgeId: string) => void;
}

// ── CanvasPalette ─────────────────────────────────────────────────────────────

export interface CanvasPaletteProps {
  /** Fired when the user drags a step type from the palette and drops it on the canvas. */
  readonly onDropNode: (type: string, position: { x: number; y: number }) => void;
}

// ── CanvasPropertyPanel ───────────────────────────────────────────────────────

export interface CanvasPropertyPanelProps {
  /**
   * The currently selected canvas node.
   * If null, the panel is collapsed or hidden.
   */
  readonly selectedNode: CanvasNode | null;
  /** Fired when the user updates any field on the selected node. */
  readonly onUpdateNode: (nodeId: string, patch: Partial<CanvasNode>) => void;
  /** Fired when the user clicks "Set as Start" in the panel. */
  readonly onSetInitial: (nodeId: string) => void;
  /** Fired when the user toggles the Terminal flag in the panel. */
  readonly onToggleTerminal: (nodeId: string) => void;
  /** Fired when the user deletes the selected node via the panel. */
  readonly onDeleteNode: (nodeId: string) => void;
}

// ── Panel sub-components (per step type) ──────────────────────────────────────

export interface StepMetaPanelProps<T extends CanvasNodeMetadata = CanvasNodeMetadata> {
  readonly metadata: T;
  readonly onChange: (updated: T) => void;
}

// ── CanvasToolbar ─────────────────────────────────────────────────────────────

export interface CanvasToolbarProps {
  /** Whether there are any past states to undo. */
  readonly canUndo: boolean;
  /** Whether there are any future states to redo. */
  readonly canRedo: boolean;
  /** Fires undo action. */
  readonly onUndo: () => void;
  /** Fires redo action. */
  readonly onRedo: () => void;
  /**
   * Current schema derived from canvas state.
   * Null when state is invalid for export. Used to enable/disable export/run buttons.
   */
  readonly currentSchema: WorkflowSchema | null;
  /** List of validation error messages to display in the toolbar. Empty = valid. */
  readonly validationErrors: ReadonlyArray<string>;
  /** Fires when the user clicks "Export JSON" — triggers clipboard copy + download. */
  readonly onExportJson: () => void;
  /** Fires when the user selects a JSON file for import. */
  readonly onImportJson: (json: string) => void;
  /** Fires when the user clicks "Run Workflow". */
  readonly onRunWorkflow: (schema: WorkflowSchema) => void;
  /** Fires when the user clicks "Clear Canvas". */
  readonly onClear: () => void;
}

// ── SchemaPreview ─────────────────────────────────────────────────────────────

export interface SchemaPreviewProps {
  /**
   * Current derived schema (null when canvas state is invalid).
   */
  readonly schema: WorkflowSchema | null;
  /** Validation errors to show alongside the preview. */
  readonly validationErrors: ReadonlyArray<string>;
  /** Whether the preview panel is visible. */
  readonly visible: boolean;
  /** Fired when the user toggles the preview panel open/closed. */
  readonly onToggle: () => void;
}

// ── CanvasPage ────────────────────────────────────────────────────────────────

/** No external props — CanvasPage is a self-contained page component. */
export type CanvasPageProps = Record<string, never>;

// ── useCanvasHistory ──────────────────────────────────────────────────────────

/** Return value of the useCanvasHistory hook. */
export interface UseCanvasHistoryResult {
  readonly history: CanvasHistoryState;
  /** Dispatch a canvas action. Non-UNDO/REDO actions push to history. */
  readonly dispatch: (action: CanvasAction) => void;
  readonly canUndo: boolean;
  readonly canRedo: boolean;
}

// ── useCanvasPersistence ──────────────────────────────────────────────────────

/** Return value of the useCanvasPersistence hook. */
export interface UseCanvasPersistenceResult {
  /** Whether a previous canvas session was found and restored from localStorage. */
  readonly wasRestored: boolean;
  /** Manually trigger a save (e.g., on explicit "Save" action). */
  readonly save: (state: CanvasState) => void;
  /** Clear the persisted canvas state from localStorage. */
  readonly clear: () => void;
}

// Re-export CanvasAction here so contracts are self-contained
export type { CanvasAction } from './CanvasActions';
