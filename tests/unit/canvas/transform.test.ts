import { describe, it, expect } from 'vitest';
import { canvasStateToWorkflowSchema, hasCycle } from '@canvas/transform';
import { CanvasExportError, createEmptyCanvasState } from '@canvas/types';
import type { CanvasNode, CanvasEdge, CanvasState } from '@canvas/types';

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

function makeEdge(id: string, source: string, target: string, cond?: string): CanvasEdge {
  return { id, sourceNodeId: source, targetNodeId: target, conditionLabel: cond };
}

function makeState(nodes: CanvasNode[], edges: CanvasEdge[], id = 'test-schema'): CanvasState {
  return { ...createEmptyCanvasState(id), nodes, edges };
}

// ── hasCycle ──────────────────────────────────────────────────────────────────

describe('hasCycle', () => {
  it('returns false for an empty graph', () => {
    expect(hasCycle([], [])).toBe(false);
  });

  it('returns false for a linear chain A→B→C', () => {
    const nodes = [makeNode('a'), makeNode('b'), makeNode('c')];
    const edges = [makeEdge('e1', 'a', 'b'), makeEdge('e2', 'b', 'c')];
    expect(hasCycle(nodes, edges)).toBe(false);
  });

  it('returns false for a branching graph A→B, A→C', () => {
    const nodes = [makeNode('a'), makeNode('b'), makeNode('c')];
    const edges = [makeEdge('e1', 'a', 'b'), makeEdge('e2', 'a', 'c')];
    expect(hasCycle(nodes, edges)).toBe(false);
  });

  it('returns true for a 2-node cycle A→B→A', () => {
    const nodes = [makeNode('a'), makeNode('b')];
    const edges = [makeEdge('e1', 'a', 'b'), makeEdge('e2', 'b', 'a')];
    expect(hasCycle(nodes, edges)).toBe(true);
  });

  it('returns true for a 3-node cycle A→B→C→A', () => {
    const nodes = [makeNode('a'), makeNode('b'), makeNode('c')];
    const edges = [makeEdge('e1', 'a', 'b'), makeEdge('e2', 'b', 'c'), makeEdge('e3', 'c', 'a')];
    expect(hasCycle(nodes, edges)).toBe(true);
  });
});

// ── canvasStateToWorkflowSchema ───────────────────────────────────────────────

describe('canvasStateToWorkflowSchema', () => {
  it('throws NO_NODES when state has no nodes', () => {
    const state = makeState([], []);
    expect(() => canvasStateToWorkflowSchema(state)).toThrow(CanvasExportError);
    try {
      canvasStateToWorkflowSchema(state);
    } catch (e) {
      expect((e as CanvasExportError).reason).toBe('NO_NODES');
    }
  });

  it('throws MISSING_INITIAL when no node is marked isInitial', () => {
    const nodes = [makeNode('a', { isTerminal: true }), makeNode('b')];
    const state = makeState(nodes, []);
    expect(() => canvasStateToWorkflowSchema(state)).toThrow(CanvasExportError);
    try {
      canvasStateToWorkflowSchema(state);
    } catch (e) {
      expect((e as CanvasExportError).reason).toBe('MISSING_INITIAL');
    }
  });

  it('throws MISSING_TERMINAL when no node is marked isTerminal', () => {
    const nodes = [makeNode('a', { isInitial: true }), makeNode('b')];
    const state = makeState(nodes, []);
    expect(() => canvasStateToWorkflowSchema(state)).toThrow(CanvasExportError);
    try {
      canvasStateToWorkflowSchema(state);
    } catch (e) {
      expect((e as CanvasExportError).reason).toBe('MISSING_TERMINAL');
    }
  });

  it('throws DUPLICATE_IDS when two nodes share an id', () => {
    const nodes = [makeNode('a', { isInitial: true }), makeNode('a', { isTerminal: true })];
    const state = makeState(nodes, []);
    expect(() => canvasStateToWorkflowSchema(state)).toThrow(CanvasExportError);
    try {
      canvasStateToWorkflowSchema(state);
    } catch (e) {
      expect((e as CanvasExportError).reason).toBe('DUPLICATE_IDS');
    }
  });

  it('throws CYCLE_DETECTED when edges form a cycle', () => {
    const nodes = [makeNode('a', { isInitial: true }), makeNode('b', { isTerminal: true })];
    const edges = [makeEdge('e1', 'a', 'b'), makeEdge('e2', 'b', 'a')];
    const state = makeState(nodes, edges);
    expect(() => canvasStateToWorkflowSchema(state)).toThrow(CanvasExportError);
    try {
      canvasStateToWorkflowSchema(state);
    } catch (e) {
      expect((e as CanvasExportError).reason).toBe('CYCLE_DETECTED');
    }
  });

  it('produces a linear 3-step schema correctly', () => {
    const nodes = [
      makeNode('step-a', { isInitial: true, label: 'Step A' }),
      makeNode('step-b', { label: 'Step B' }),
      makeNode('step-c', { isTerminal: true, label: 'Step C' }),
    ];
    const edges = [makeEdge('e1', 'step-a', 'step-b'), makeEdge('e2', 'step-b', 'step-c')];
    const state = makeState(nodes, edges);
    const schema = canvasStateToWorkflowSchema(state);

    expect(schema.id).toBe('test-schema');
    expect(schema.initialStep).toBe('step-a');
    expect(schema.steps).toHaveLength(3);
    expect(schema.steps[0].id).toBe('step-a');
    expect(schema.steps[0].transitions[0].target).toBe('step-b');
    expect(schema.steps[1].transitions[0].target).toBe('step-c');
    expect(schema.steps[2].terminal).toBe(true);
  });

  it('produces a branching workflow (A→B, A→C) with 2 transitions on A', () => {
    const nodes = [
      makeNode('a', { isInitial: true }),
      makeNode('b', { isTerminal: true }),
      makeNode('c', { isTerminal: true }),
    ];
    const edges = [makeEdge('e1', 'a', 'b'), makeEdge('e2', 'a', 'c')];
    const state = makeState(nodes, edges);
    const schema = canvasStateToWorkflowSchema(state);

    expect(schema.steps[0].transitions).toHaveLength(2);
    expect(schema.steps[0].transitions[0].target).toBe('b');
    expect(schema.steps[0].transitions[1].target).toBe('c');
  });

  it('does not emit condition functions in TransitionRule (string labels only)', () => {
    const nodes = [makeNode('a', { isInitial: true }), makeNode('b', { isTerminal: true })];
    const edges = [makeEdge('e1', 'a', 'b', "role === 'admin'")];
    const state = makeState(nodes, edges);
    const schema = canvasStateToWorkflowSchema(state);

    const transition = schema.steps[0].transitions[0];
    expect(transition).not.toHaveProperty('condition');
    expect(transition.target).toBe('b');
  });

  it('passes through form metadata correctly', () => {
    const nodes = [
      makeNode('form-step', {
        isInitial: true,
        isTerminal: true,
        type: 'form',
        metadata: {
          type: 'form',
          fields: [
            { name: 'name', label: 'Full Name', fieldType: 'text' },
            { name: 'email', label: 'Email', fieldType: 'email' },
          ],
        },
      }),
    ];
    const state = makeState(nodes, []);
    const schema = canvasStateToWorkflowSchema(state);

    const meta = schema.steps[0].metadata as Record<string, unknown>;
    expect(Array.isArray(meta.fields)).toBe(true);
    const fields = meta.fields as Array<{ name: string; fieldType: string }>;
    expect(fields).toHaveLength(2);
    expect(fields[0].name).toBe('name');
    expect(fields[1].fieldType).toBe('email');
  });

  it('passes through approval metadata correctly', () => {
    const nodes = [
      makeNode('approval-step', {
        isInitial: true,
        isTerminal: true,
        type: 'approval',
        metadata: { type: 'approval', question: 'Approve this?' },
      }),
    ];
    const state = makeState(nodes, []);
    const schema = canvasStateToWorkflowSchema(state);

    const meta = schema.steps[0].metadata as Record<string, unknown>;
    expect(meta.question).toBe('Approve this?');
  });

  it('throws CYCLE_DETECTED for a self-loop (A→A)', () => {
    const nodes = [makeNode('a', { isInitial: true, isTerminal: true })];
    // Self-loop edge — hasCycle should detect this
    const edges = [makeEdge('e1', 'a', 'a')];
    const state = makeState(nodes, edges);
    expect(() => canvasStateToWorkflowSchema(state)).toThrow(CanvasExportError);
    try {
      canvasStateToWorkflowSchema(state);
    } catch (e) {
      expect((e as CanvasExportError).reason).toBe('CYCLE_DETECTED');
    }
  });
});
