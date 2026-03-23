// Canvas domain types — serialisable (JSON-safe), no React imports.
// See: specs/002-visual-workflow-canvas/data-model.md

// ── Primitives ────────────────────────────────────────────────────────────────

export interface CanvasPosition {
  x: number;
  y: number;
}

export interface CanvasViewport {
  x: number;
  y: number;
  zoom: number;
}

// ── Node Metadata (discriminated union by step type) ──────────────────────────

export interface InfoNodeMetadata {
  readonly type: 'info';
  readonly content: string;
}

export interface FormFieldDef {
  readonly name: string;
  readonly label: string;
  readonly fieldType: 'text' | 'email' | 'number' | 'select' | 'radio';
  readonly required?: boolean;
  readonly options?: ReadonlyArray<{ readonly label: string; readonly value: string }>;
}

export interface FormNodeMetadata {
  readonly type: 'form';
  readonly fields: ReadonlyArray<FormFieldDef>;
}

export interface ConfirmationSectionDef {
  readonly title: string;
  readonly fields: ReadonlyArray<string>;
}

export interface ConfirmationNodeMetadata {
  readonly type: 'confirmation';
  readonly sections: ReadonlyArray<ConfirmationSectionDef>;
}

export interface ApprovalNodeMetadata {
  readonly type: 'approval';
  readonly question: string;
}

export interface UnknownNodeMetadata {
  readonly type: string;
  readonly [key: string]: unknown;
}

export type CanvasNodeMetadata =
  | InfoNodeMetadata
  | FormNodeMetadata
  | ConfirmationNodeMetadata
  | ApprovalNodeMetadata
  | UnknownNodeMetadata;

// ── Core Domain Types ─────────────────────────────────────────────────────────

export interface CanvasNode {
  readonly id: string;
  readonly type: string;
  readonly label: string;
  readonly description?: string;
  readonly position: CanvasPosition;
  readonly metadata: CanvasNodeMetadata;
  readonly isInitial: boolean;
  readonly isTerminal: boolean;
}

export interface CanvasEdge {
  readonly id: string;
  readonly sourceNodeId: string;
  readonly targetNodeId: string;
  readonly conditionLabel?: string;
}

export interface CanvasState {
  readonly schemaId: string;
  readonly nodes: ReadonlyArray<CanvasNode>;
  readonly edges: ReadonlyArray<CanvasEdge>;
  readonly viewport: CanvasViewport;
  readonly lastModified: string;
}

export interface CanvasHistoryState {
  readonly past: ReadonlyArray<CanvasState>;
  readonly present: CanvasState;
  readonly future: ReadonlyArray<CanvasState>;
}

// ── Error Types ───────────────────────────────────────────────────────────────

export type CanvasExportErrorReason =
  | 'NO_NODES'
  | 'MISSING_INITIAL'
  | 'MISSING_TERMINAL'
  | 'CYCLE_DETECTED'
  | 'DUPLICATE_IDS'
  | 'VALIDATION_FAILED';

export class CanvasExportError extends Error {
  public readonly reason: CanvasExportErrorReason;

  constructor(reason: CanvasExportErrorReason, message: string) {
    super(message);
    this.name = 'CanvasExportError';
    this.reason = reason;
  }
}

// ── Constants & Helpers ───────────────────────────────────────────────────────

export const BUILT_IN_STEP_TYPES = ['info', 'form', 'confirmation', 'approval'] as const;
export type BuiltInStepType = (typeof BUILT_IN_STEP_TYPES)[number];

export function createEmptyCanvasState(schemaId: string): CanvasState {
  return {
    schemaId,
    nodes: [],
    edges: [],
    viewport: { x: 0, y: 0, zoom: 1 },
    lastModified: new Date().toISOString(),
  };
}

// ── Component Data Types (React Flow node/edge data payloads) ─────────────────

export interface StepNodeData {
  readonly canvasNode: CanvasNode;
  readonly isSelected: boolean;
  readonly onDelete: (nodeId: string) => void;
  readonly onSetInitial: (nodeId: string) => void;
  readonly onToggleTerminal: (nodeId: string) => void;
}

export interface ConditionEdgeData {
  readonly canvasEdge: CanvasEdge;
  readonly onUpdateCondition: (edgeId: string, label: string) => void;
  readonly onDelete: (edgeId: string) => void;
}

// ── Actions (discriminated union) ─────────────────────────────────────────────

export type CanvasAction =
  | { readonly type: 'ADD_NODE'; readonly node: CanvasNode }
  | { readonly type: 'REMOVE_NODE'; readonly nodeId: string }
  | { readonly type: 'MOVE_NODE'; readonly nodeId: string; readonly position: CanvasPosition }
  | {
      readonly type: 'UPDATE_NODE';
      readonly nodeId: string;
      readonly patch: Partial<Omit<CanvasNode, 'id'>>;
    }
  | { readonly type: 'SET_INITIAL'; readonly nodeId: string }
  | { readonly type: 'TOGGLE_TERMINAL'; readonly nodeId: string }
  | { readonly type: 'ADD_EDGE'; readonly edge: CanvasEdge }
  | { readonly type: 'REMOVE_EDGE'; readonly edgeId: string }
  | { readonly type: 'UPDATE_EDGE'; readonly edgeId: string; readonly conditionLabel: string }
  | { readonly type: 'UNDO' }
  | { readonly type: 'REDO' }
  | { readonly type: 'RESTORE'; readonly state: CanvasState }
  | { readonly type: 'CLEAR' };
