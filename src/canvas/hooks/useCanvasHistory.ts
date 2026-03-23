import { useReducer } from 'react';
import type {
  CanvasAction,
  CanvasEdge,
  CanvasHistoryState,
  CanvasNode,
  CanvasState,
} from '../types';
import { createEmptyCanvasState } from '../types';

const HISTORY_LIMIT = 20;

// ── Pure reducer ──────────────────────────────────────────────────────────────

function applyAction(state: CanvasState, action: CanvasAction): CanvasState {
  const now = new Date().toISOString();

  switch (action.type) {
    case 'ADD_NODE':
      return { ...state, nodes: [...state.nodes, action.node], lastModified: now };

    case 'REMOVE_NODE': {
      const nodes = state.nodes.filter((n) => n.id !== action.nodeId);
      const edges = state.edges.filter(
        (e) => e.sourceNodeId !== action.nodeId && e.targetNodeId !== action.nodeId,
      );
      return { ...state, nodes, edges, lastModified: now };
    }

    case 'MOVE_NODE': {
      const nodes = state.nodes.map((n) =>
        n.id === action.nodeId ? { ...n, position: action.position } : n,
      );
      return { ...state, nodes, lastModified: now };
    }

    case 'UPDATE_NODE': {
      const nodes = state.nodes.map((n) =>
        n.id === action.nodeId ? ({ ...n, ...action.patch } as CanvasNode) : n,
      );
      return { ...state, nodes, lastModified: now };
    }

    case 'SET_INITIAL': {
      const nodes = state.nodes.map((n) => ({ ...n, isInitial: n.id === action.nodeId }));
      return { ...state, nodes, lastModified: now };
    }

    case 'TOGGLE_TERMINAL': {
      const nodes = state.nodes.map((n) =>
        n.id === action.nodeId ? { ...n, isTerminal: !n.isTerminal } : n,
      );
      return { ...state, nodes, lastModified: now };
    }

    case 'ADD_EDGE': {
      // Prevent self-loops
      if (action.edge.sourceNodeId === action.edge.targetNodeId) return state;
      return { ...state, edges: [...state.edges, action.edge], lastModified: now };
    }

    case 'REMOVE_EDGE': {
      const edges = state.edges.filter((e) => e.id !== action.edgeId);
      return { ...state, edges, lastModified: now };
    }

    case 'UPDATE_EDGE': {
      const edges = state.edges.map((e) =>
        e.id === action.edgeId
          ? ({ ...e, conditionLabel: action.conditionLabel } as CanvasEdge)
          : e,
      );
      return { ...state, edges, lastModified: now };
    }

    default:
      return state;
  }
}

// ── History reducer ───────────────────────────────────────────────────────────

function historyReducer(histState: CanvasHistoryState, action: CanvasAction): CanvasHistoryState {
  if (action.type === 'UNDO') {
    if (histState.past.length === 0) return histState;
    const past = [...histState.past];
    const previous = past.pop()!;
    return {
      past,
      present: previous,
      future: [histState.present, ...histState.future].slice(0, HISTORY_LIMIT),
    };
  }

  if (action.type === 'REDO') {
    if (histState.future.length === 0) return histState;
    const future = [...histState.future];
    const next = future.shift()!;
    return {
      past: [...histState.past, histState.present].slice(-HISTORY_LIMIT),
      present: next,
      future,
    };
  }

  if (action.type === 'RESTORE') {
    return { past: [], present: action.state, future: [] };
  }

  if (action.type === 'CLEAR') {
    return {
      past: [...histState.past, histState.present].slice(-HISTORY_LIMIT),
      present: createEmptyCanvasState(histState.present.schemaId),
      future: [],
    };
  }

  // All other actions: push current present to past and apply action
  const newPresent = applyAction(histState.present, action);
  if (newPresent === histState.present) return histState; // noop guard
  return {
    past: [...histState.past, histState.present].slice(-HISTORY_LIMIT),
    present: newPresent,
    future: [],
  };
}

// ── Hook ──────────────────────────────────────────────────────────────────────

export interface UseCanvasHistoryResult {
  readonly history: CanvasHistoryState;
  readonly dispatch: (action: CanvasAction) => void;
  readonly canUndo: boolean;
  readonly canRedo: boolean;
}

export function useCanvasHistory(initialState: CanvasState): UseCanvasHistoryResult {
  const [history, dispatch] = useReducer(historyReducer, {
    past: [],
    present: initialState,
    future: [],
  });

  return {
    history,
    dispatch,
    canUndo: history.past.length > 0,
    canRedo: history.future.length > 0,
  };
}

// Export pure reducer and action applier for testing
export { historyReducer, applyAction };
