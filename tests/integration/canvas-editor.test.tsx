import { describe, it, expect } from 'vitest';
import { canvasStateToWorkflowSchema, importFromJson } from '@canvas/transform';
import { createEmptyCanvasState } from '@canvas/types';
import type { CanvasNode, CanvasEdge, CanvasState } from '@canvas/types';

// ── Helpers ───────────────────────────────────────────────────────────────────

function makeFormNode(overrides: Partial<CanvasNode> = {}): CanvasNode {
  return {
    id: 'form-step',
    type: 'form',
    label: 'My Form',
    position: { x: 0, y: 0 },
    metadata: {
      type: 'form',
      fields: [
        { name: 'name', label: 'Full Name', fieldType: 'text' },
        { name: 'email', label: 'Email', fieldType: 'email' },
      ],
    },
    isInitial: true,
    isTerminal: true,
    ...overrides,
  };
}

function makeState(nodes: CanvasNode[], edges: CanvasEdge[] = []): CanvasState {
  return { ...createEmptyCanvasState('canvas-schema'), nodes, edges };
}

// ── Integration tests ─────────────────────────────────────────────────────────

describe('Canvas editor integration', () => {
  it('form node metadata.fields survives canvasStateToWorkflowSchema round-trip', () => {
    const state = makeState([makeFormNode()]);
    const schema = canvasStateToWorkflowSchema(state);

    expect(schema.steps).toHaveLength(1);
    const meta = schema.steps[0].metadata as Record<string, unknown>;
    const fields = meta.fields as Array<{ name: string; label: string; fieldType: string }>;
    expect(Array.isArray(fields)).toBe(true);
    expect(fields).toHaveLength(2);
    expect(fields[0].name).toBe('name');
    expect(fields[0].fieldType).toBe('text');
    expect(fields[1].name).toBe('email');
    expect(fields[1].fieldType).toBe('email');
  });

  it('produces correct schema.initialStep from the initial node', () => {
    const nodes = [
      makeFormNode({ isInitial: true, isTerminal: false }),
      {
        id: 'end-step',
        type: 'approval',
        label: 'Approve',
        position: { x: 200, y: 0 },
        metadata: { type: 'approval', question: 'Ok?' },
        isInitial: false,
        isTerminal: true,
      },
    ];
    const edges: CanvasEdge[] = [{ id: 'e1', sourceNodeId: 'form-step', targetNodeId: 'end-step' }];
    const state = makeState(nodes, edges);
    const schema = canvasStateToWorkflowSchema(state);

    expect(schema.initialStep).toBe('form-step');
    expect(schema.steps[1].terminal).toBe(true);
  });

  it('form step transitions are wired correctly', () => {
    const nodes: CanvasNode[] = [
      makeFormNode({ isInitial: true, isTerminal: false }),
      {
        id: 'end',
        type: 'info',
        label: 'Done',
        position: { x: 200, y: 0 },
        metadata: { type: 'info', content: 'Done' },
        isInitial: false,
        isTerminal: true,
      },
    ];
    const edges: CanvasEdge[] = [{ id: 'e1', sourceNodeId: 'form-step', targetNodeId: 'end' }];
    const schema = canvasStateToWorkflowSchema(makeState(nodes, edges));

    expect(schema.steps[0].transitions[0].target).toBe('end');
    expect(schema.steps[0].transitions[0]).not.toHaveProperty('condition');
  });
});

describe('Export/import round-trip integration', () => {
  it('reconstructs 3 nodes with matching id, label, type, isInitial, isTerminal', () => {
    const nodes: CanvasNode[] = [
      {
        id: 'node-a',
        type: 'info',
        label: 'Welcome',
        position: { x: 0, y: 0 },
        metadata: { type: 'info', content: 'Hello' },
        isInitial: true,
        isTerminal: false,
      },
      {
        id: 'node-b',
        type: 'form',
        label: 'Registration',
        position: { x: 250, y: 0 },
        metadata: { type: 'form', fields: [] },
        isInitial: false,
        isTerminal: false,
      },
      {
        id: 'node-c',
        type: 'approval',
        label: 'Approve',
        position: { x: 500, y: 0 },
        metadata: { type: 'approval', question: 'Approve?' },
        isInitial: false,
        isTerminal: true,
      },
    ];
    const edges: CanvasEdge[] = [
      { id: 'e1', sourceNodeId: 'node-a', targetNodeId: 'node-b' },
      { id: 'e2', sourceNodeId: 'node-b', targetNodeId: 'node-c' },
    ];
    const original = makeState(nodes, edges);

    // Export to JSON string
    const schema = canvasStateToWorkflowSchema(original);
    const json = JSON.stringify(schema, null, 2);

    // Import back
    const restored = importFromJson(json, 'canvas-schema');

    expect(restored.nodes).toHaveLength(3);
    const ids = restored.nodes.map((n) => n.id);
    expect(ids).toContain('node-a');
    expect(ids).toContain('node-b');
    expect(ids).toContain('node-c');

    const nodeA = restored.nodes.find((n) => n.id === 'node-a')!;
    const nodeC = restored.nodes.find((n) => n.id === 'node-c')!;

    expect(nodeA.label).toBe('Welcome');
    expect(nodeA.type).toBe('info');
    expect(nodeA.isInitial).toBe(true);
    expect(nodeA.isTerminal).toBe(false);

    expect(nodeC.isTerminal).toBe(true);
    expect(nodeC.isInitial).toBe(false);
  });
});
