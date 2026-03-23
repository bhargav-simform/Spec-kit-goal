import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi } from 'vitest';
import { ConditionEdge } from '@canvas/edges/ConditionEdge';
import type { CanvasEdge } from '@canvas/types';
import { Position } from '@xyflow/react';

// Mock React Flow edge primitives
vi.mock('@xyflow/react', () => ({
  BaseEdge: ({ id }: { id: string }) => <svg data-testid={`edge-${id}`} />,
  EdgeLabelRenderer: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  getBezierPath: () => ['M0,0', 100, 100],
  Position: { Top: 'top', Bottom: 'bottom', Left: 'left', Right: 'right' },
}));

function makeEdge(overrides: Partial<CanvasEdge> = {}): CanvasEdge {
  return {
    id: 'edge-1',
    sourceNodeId: 'a',
    targetNodeId: 'b',
    conditionLabel: '',
    ...overrides,
  };
}

function renderEdge(
  canvasEdge: CanvasEdge,
  callbacks: {
    onUpdateCondition?: (id: string, label: string) => void;
    onDelete?: (id: string) => void;
  } = {},
) {
  const data = {
    canvasEdge,
    onUpdateCondition: callbacks.onUpdateCondition ?? vi.fn(),
    onDelete: callbacks.onDelete ?? vi.fn(),
  };
  return render(
    <ConditionEdge
      id={canvasEdge.id}
      source={canvasEdge.sourceNodeId}
      target={canvasEdge.targetNodeId}
      sourceX={0}
      sourceY={0}
      targetX={100}
      targetY={100}
      sourcePosition={Position.Bottom}
      targetPosition={Position.Top}
      data={data as unknown as Record<string, unknown>}
      selected={false}
      markerEnd=""
      pathOptions={{}}
      interactionWidth={20}
    />,
  );
}

describe('ConditionEdge', () => {
  it('renders the condition label input', () => {
    renderEdge(makeEdge({ conditionLabel: 'approved' }));
    const input = screen.getByRole('textbox', { name: /edge condition label/i });
    expect(input).toBeDefined();
    expect((input as HTMLInputElement).value).toBe('approved');
  });

  it('renders empty input when conditionLabel is empty', () => {
    renderEdge(makeEdge({ conditionLabel: '' }));
    const input = screen.getByRole('textbox') as HTMLInputElement;
    expect(input.value).toBe('');
  });

  it('fires onUpdateCondition with edgeId and new label when input changes', async () => {
    const onUpdateCondition = vi.fn();
    renderEdge(makeEdge({ id: 'e42', conditionLabel: '' }), { onUpdateCondition });
    const input = screen.getByRole('textbox');
    await userEvent.type(input, 'yes');
    // onUpdateCondition called for each character typed
    const calls = onUpdateCondition.mock.calls;
    expect(calls.length).toBeGreaterThan(0);
    expect(calls[calls.length - 1][0]).toBe('e42');
  });

  it('renders delete button with accessible aria-label', () => {
    renderEdge(makeEdge());
    const btn = screen.getByLabelText('Delete connection');
    expect(btn).toBeDefined();
  });

  it('fires onDelete with edgeId when delete button clicked', async () => {
    const onDelete = vi.fn();
    renderEdge(makeEdge({ id: 'e99' }), { onDelete });
    const btn = screen.getByLabelText('Delete connection');
    await userEvent.click(btn);
    expect(onDelete).toHaveBeenCalledWith('e99');
  });
});
