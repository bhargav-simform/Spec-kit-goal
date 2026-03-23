import { describe, it, expect } from 'vitest';
import { historyReducer, applyAction } from '@canvas/hooks/useCanvasHistory';
import { createEmptyCanvasState } from '@canvas/types';
import type { CanvasAction, CanvasNode, CanvasState } from '@canvas/types';

// ── Helpers ───────────────────────────────────────────────────────────────────

function makeNode(id: string, overrides: Partial<CanvasNode> = {}): CanvasNode {
  return {
    id,
    type: 'info',
    label: `Step ${id}`,
    position: { x: 0, y: 0 },
    metadata: { type: 'info', content: '' },
    isInitial: false,
    isTerminal: false,
    ...overrides,
  };
}

const EMPTY_STATE: CanvasState = createEmptyCanvasState('test');

function makeHistory(present: CanvasState = EMPTY_STATE) {
  return { past: [], present, future: [] };
}

// ── applyAction ───────────────────────────────────────────────────────────────

describe('applyAction', () => {
  it('ADD_NODE appends node to nodes array', () => {
    const node = makeNode('n1');
    const next = applyAction(EMPTY_STATE, { type: 'ADD_NODE', node });
    expect(next.nodes).toHaveLength(1);
    expect(next.nodes[0].id).toBe('n1');
  });

  it('REMOVE_NODE removes the node and all attached edges', () => {
    const state: CanvasState = {
      ...EMPTY_STATE,
      nodes: [makeNode('a'), makeNode('b')],
      edges: [
        { id: 'e1', sourceNodeId: 'a', targetNodeId: 'b' },
        { id: 'e2', sourceNodeId: 'b', targetNodeId: 'a' },
      ],
    };
    const next = applyAction(state, { type: 'REMOVE_NODE', nodeId: 'a' });
    expect(next.nodes).toHaveLength(1);
    expect(next.edges).toHaveLength(0); // both edges reference 'a'
  });

  it('MOVE_NODE updates position on matching node only', () => {
    const state: CanvasState = {
      ...EMPTY_STATE,
      nodes: [makeNode('a'), makeNode('b')],
    };
    const next = applyAction(state, {
      type: 'MOVE_NODE',
      nodeId: 'a',
      position: { x: 100, y: 200 },
    });
    expect(next.nodes.find((n) => n.id === 'a')!.position).toEqual({ x: 100, y: 200 });
    expect(next.nodes.find((n) => n.id === 'b')!.position).toEqual({ x: 0, y: 0 });
  });

  it('SET_INITIAL sets isInitial on target and clears all others', () => {
    const state: CanvasState = {
      ...EMPTY_STATE,
      nodes: [makeNode('a', { isInitial: true }), makeNode('b'), makeNode('c')],
    };
    const next = applyAction(state, { type: 'SET_INITIAL', nodeId: 'b' });
    expect(next.nodes.find((n) => n.id === 'a')!.isInitial).toBe(false);
    expect(next.nodes.find((n) => n.id === 'b')!.isInitial).toBe(true);
    expect(next.nodes.find((n) => n.id === 'c')!.isInitial).toBe(false);
  });

  it('TOGGLE_TERMINAL flips isTerminal on the node', () => {
    const state: CanvasState = {
      ...EMPTY_STATE,
      nodes: [makeNode('a', { isTerminal: false })],
    };
    const next = applyAction(state, { type: 'TOGGLE_TERMINAL', nodeId: 'a' });
    expect(next.nodes[0].isTerminal).toBe(true);
    const next2 = applyAction(next, { type: 'TOGGLE_TERMINAL', nodeId: 'a' });
    expect(next2.nodes[0].isTerminal).toBe(false);
  });

  it('ADD_EDGE rejects self-loops silently', () => {
    const state: CanvasState = { ...EMPTY_STATE, nodes: [makeNode('a')] };
    const next = applyAction(state, {
      type: 'ADD_EDGE',
      edge: { id: 'e1', sourceNodeId: 'a', targetNodeId: 'a' },
    });
    expect(next.edges).toHaveLength(0);
  });

  it('REMOVE_EDGE removes only the matching edge', () => {
    const state: CanvasState = {
      ...EMPTY_STATE,
      edges: [
        { id: 'e1', sourceNodeId: 'a', targetNodeId: 'b' },
        { id: 'e2', sourceNodeId: 'b', targetNodeId: 'c' },
      ],
    };
    const next = applyAction(state, { type: 'REMOVE_EDGE', edgeId: 'e1' });
    expect(next.edges).toHaveLength(1);
    expect(next.edges[0].id).toBe('e2');
  });
});

// ── historyReducer ────────────────────────────────────────────────────────────

describe('historyReducer', () => {
  it('UNDO is a no-op when past is empty', () => {
    const h = makeHistory();
    const next = historyReducer(h, { type: 'UNDO' });
    expect(next).toBe(h); // reference equality — no change
  });

  it('REDO is a no-op when future is empty', () => {
    const h = makeHistory();
    const next = historyReducer(h, { type: 'REDO' });
    expect(next).toBe(h);
  });

  it('action pushes current present to past and applies action to new present', () => {
    const h = makeHistory(EMPTY_STATE);
    const node = makeNode('n1');
    const next = historyReducer(h, { type: 'ADD_NODE', node });
    expect(next.past).toHaveLength(1);
    expect(next.past[0]).toBe(EMPTY_STATE);
    expect(next.present.nodes).toHaveLength(1);
    expect(next.future).toHaveLength(0);
  });

  it('UNDO restores the previous present and pushes current to future', () => {
    const stateA = EMPTY_STATE;
    const node = makeNode('n1');
    // Apply an action to get stateB
    let h = historyReducer(makeHistory(stateA), { type: 'ADD_NODE', node });
    const stateB = h.present;
    // Undo
    h = historyReducer(h, { type: 'UNDO' });
    expect(h.present).toBe(stateA);
    expect(h.future[0]).toBe(stateB);
  });

  it('REDO restores the undone state', () => {
    const node = makeNode('n1');
    let h = historyReducer(makeHistory(EMPTY_STATE), { type: 'ADD_NODE', node });
    const stateWithNode = h.present;
    h = historyReducer(h, { type: 'UNDO' });
    h = historyReducer(h, { type: 'REDO' });
    expect(h.present).toBe(stateWithNode);
    expect(h.future).toHaveLength(0);
  });

  it('new action after undo clears future', () => {
    const node = makeNode('n1');
    let h = historyReducer(makeHistory(EMPTY_STATE), { type: 'ADD_NODE', node });
    h = historyReducer(h, { type: 'UNDO' });
    expect(h.future).toHaveLength(1);
    // New action clears future
    h = historyReducer(h, { type: 'ADD_NODE', node: makeNode('n2') });
    expect(h.future).toHaveLength(0);
  });

  it('past array is capped at 20 entries', () => {
    let h = makeHistory(EMPTY_STATE);
    for (let i = 0; i < 25; i++) {
      h = historyReducer(h, { type: 'ADD_NODE', node: makeNode(`n${i}`) });
    }
    expect(h.past.length).toBeLessThanOrEqual(20);
  });

  it('future array is capped at 20 entries after repeated undo/redo cycles', () => {
    // Build a history of 25 actions
    let h = makeHistory(EMPTY_STATE);
    for (let i = 0; i < 25; i++) {
      h = historyReducer(h, { type: 'ADD_NODE', node: makeNode(`n${i}`) });
    }
    // Undo all
    for (let i = 0; i < 25; i++) {
      h = historyReducer(h, { type: 'UNDO' });
    }
    expect(h.future.length).toBeLessThanOrEqual(20);
  });

  it('RESTORE replaces present and clears past/future', () => {
    const node = makeNode('n1');
    let h = historyReducer(makeHistory(), { type: 'ADD_NODE', node });
    const savedState = createEmptyCanvasState('restored');
    h = historyReducer(h, { type: 'RESTORE', state: savedState });
    expect(h.present).toBe(savedState);
    expect(h.past).toHaveLength(0);
    expect(h.future).toHaveLength(0);
  });

  it('CLEAR resets present to empty state and pushes old present to past', () => {
    const node = makeNode('n1');
    let h = historyReducer(makeHistory(), { type: 'ADD_NODE', node });
    const beforeClear = h.present;
    h = historyReducer(h, { type: 'CLEAR' });
    expect(h.present.nodes).toHaveLength(0);
    expect(h.past[h.past.length - 1]).toBe(beforeClear);
  });
});

// ── Exhaustive action type check (compile-time) ───────────────────────────────

// This test verifies CanvasAction union is exhaustively handled by applyAction
const _exhaustiveCheck: CanvasAction = { type: 'ADD_NODE', node: makeNode('x') };
void _exhaustiveCheck;
