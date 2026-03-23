/**
 * CanvasActions.ts
 *
 * Discriminated union of all canvas reducer actions.
 * Used by useCanvasHistory to dispatch state changes and build the undo/redo history stack.
 *
 * Each action type maps to a canvas state transition documented in:
 *   specs/002-visual-workflow-canvas/data-model.md  (State Transitions section)
 */

import type { CanvasNode, CanvasEdge, CanvasState, CanvasPosition } from './CanvasTypes';

// ── Node actions ──────────────────────────────────────────────────────────────

export interface AddNodeAction {
  readonly type: 'ADD_NODE';
  readonly node: CanvasNode;
}

export interface RemoveNodeAction {
  readonly type: 'REMOVE_NODE';
  readonly nodeId: string;
}

export interface MoveNodeAction {
  readonly type: 'MOVE_NODE';
  readonly nodeId: string;
  readonly position: CanvasPosition;
}

export interface UpdateNodeAction {
  readonly type: 'UPDATE_NODE';
  readonly nodeId: string;
  /** Partial update merged onto the existing node (shallow merge). */
  readonly patch: Partial<Omit<CanvasNode, 'id'>>;
}

export interface SetInitialAction {
  readonly type: 'SET_INITIAL';
  /** Sets this node as initial; clears isInitial on all other nodes. */
  readonly nodeId: string;
}

export interface ToggleTerminalAction {
  readonly type: 'TOGGLE_TERMINAL';
  readonly nodeId: string;
}

// ── Edge actions ──────────────────────────────────────────────────────────────

export interface AddEdgeAction {
  readonly type: 'ADD_EDGE';
  readonly edge: CanvasEdge;
}

export interface RemoveEdgeAction {
  readonly type: 'REMOVE_EDGE';
  readonly edgeId: string;
}

export interface UpdateEdgeAction {
  readonly type: 'UPDATE_EDGE';
  readonly edgeId: string;
  readonly conditionLabel: string;
}

// ── History actions ───────────────────────────────────────────────────────────

export interface UndoAction {
  readonly type: 'UNDO';
}

export interface RedoAction {
  readonly type: 'REDO';
}

// ── Session actions ───────────────────────────────────────────────────────────

export interface RestoreAction {
  readonly type: 'RESTORE';
  /** Full canvas state to restore (e.g., from localStorage). */
  readonly state: CanvasState;
}

export interface ClearAction {
  readonly type: 'CLEAR';
}

// ── Discriminated union ───────────────────────────────────────────────────────

export type CanvasAction =
  | AddNodeAction
  | RemoveNodeAction
  | MoveNodeAction
  | UpdateNodeAction
  | SetInitialAction
  | ToggleTerminalAction
  | AddEdgeAction
  | RemoveEdgeAction
  | UpdateEdgeAction
  | UndoAction
  | RedoAction
  | RestoreAction
  | ClearAction;

/** Subset of actions that mutate canvas content (push to undo history). */
export type HistoryMutatingAction = Exclude<
  CanvasAction,
  UndoAction | RedoAction | RestoreAction
>;
