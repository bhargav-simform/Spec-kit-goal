/**
 * CanvasTypes.ts
 *
 * Core domain types for the Visual Workflow Canvas Editor.
 * These types define the shape of canvas state — they are serialisable (JSON-safe)
 * and are separate from React Flow's internal Node/Edge types.
 *
 * Usage:
 *   import type { CanvasNode, CanvasEdge, CanvasState } from '@canvas/types';
 *
 * See: specs/002-visual-workflow-canvas/data-model.md for full documentation.
 */

// ── Primitives ────────────────────────────────────────────────────────────────

export interface CanvasPosition {
  readonly x: number;
  readonly y: number;
}

export interface CanvasViewport {
  readonly x: number;
  readonly y: number;
  readonly zoom: number;
}

// ── Node Metadata (discriminated union) ───────────────────────────────────────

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

// ── Errors ────────────────────────────────────────────────────────────────────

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

// ── Helpers ───────────────────────────────────────────────────────────────────

/** Built-in step types supported by the canvas palette. */
export const BUILT_IN_STEP_TYPES = ['info', 'form', 'confirmation', 'approval'] as const;
export type BuiltInStepType = (typeof BUILT_IN_STEP_TYPES)[number];

/** Default empty CanvasState for a new canvas session. */
export function createEmptyCanvasState(schemaId: string): CanvasState {
  return {
    schemaId,
    nodes: [],
    edges: [],
    viewport: { x: 0, y: 0, zoom: 1 },
    lastModified: new Date().toISOString(),
  };
}
