import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi } from 'vitest';
import { StepNode } from '@canvas/nodes/StepNode';
import type { CanvasNode } from '@canvas/types';

// React Flow mocks
vi.mock('@xyflow/react', () => ({
  Handle: ({ 'aria-label': ariaLabel }: { 'aria-label': string }) => (
    <div data-testid="handle" aria-label={ariaLabel} />
  ),
  Position: { Top: 'top', Bottom: 'bottom' },
}));

function makeNode(overrides: Partial<CanvasNode> = {}): CanvasNode {
  return {
    id: 'node-1',
    type: 'info',
    label: 'My Info Step',
    position: { x: 0, y: 0 },
    metadata: { type: 'info', content: '' },
    isInitial: false,
    isTerminal: false,
    ...overrides,
  };
}

function renderStepNode(
  canvasNode: CanvasNode,
  callbacks: Partial<{
    onDelete: (id: string) => void;
    onSetInitial: (id: string) => void;
    onToggleTerminal: (id: string) => void;
  }> = {},
) {
  const data = {
    canvasNode,
    isSelected: false,
    onDelete: callbacks.onDelete ?? vi.fn(),
    onSetInitial: callbacks.onSetInitial ?? vi.fn(),
    onToggleTerminal: callbacks.onToggleTerminal ?? vi.fn(),
  };
  return render(
    <StepNode
      id={canvasNode.id}
      type="step"
      data={data as unknown as Record<string, unknown>}
      dragging={false}
      selected={false}
      zIndex={0}
      isConnectable
      positionAbsoluteX={0}
      positionAbsoluteY={0}
    />,
  );
}

describe('StepNode', () => {
  it('renders the label text', () => {
    renderStepNode(makeNode({ label: 'My Info Step' }));
    expect(screen.getByText('My Info Step')).toBeDefined();
  });

  it('renders the step-type tag', () => {
    renderStepNode(
      makeNode({ type: 'form', label: 'Form Step', metadata: { type: 'form', fields: [] } }),
    );
    expect(screen.getByText('form')).toBeDefined();
  });

  it('renders a top Handle with correct aria-label', () => {
    renderStepNode(makeNode({ label: 'Test Node' }));
    const handles = screen.getAllByTestId('handle');
    const inputHandle = handles.find(
      (h) => h.getAttribute('aria-label') === 'Input port for Test Node',
    );
    expect(inputHandle).toBeDefined();
  });

  it('renders a bottom Handle with correct aria-label', () => {
    renderStepNode(makeNode({ label: 'Test Node' }));
    const handles = screen.getAllByTestId('handle');
    const outputHandle = handles.find(
      (h) => h.getAttribute('aria-label') === 'Output port for Test Node',
    );
    expect(outputHandle).toBeDefined();
  });

  it('fires onDelete with correct nodeId when delete button clicked', async () => {
    const onDelete = vi.fn();
    renderStepNode(makeNode({ id: 'abc', label: 'Step' }), { onDelete });
    const deleteBtn = screen.getByRole('button', { name: /delete step Step/i });
    await userEvent.click(deleteBtn);
    expect(onDelete).toHaveBeenCalledWith('abc');
  });

  it('renders two Handles total (input + output)', () => {
    renderStepNode(makeNode());
    const handles = screen.getAllByTestId('handle');
    expect(handles).toHaveLength(2);
  });

  it('is accessible — delete button has aria-label', () => {
    renderStepNode(makeNode({ label: 'Accessible Step' }));
    const btn = screen.getByLabelText(/delete step accessible step/i);
    expect(btn).toBeDefined();
  });

  // US3: Start/End badges
  it('renders "Start" tag when isInitial=true', () => {
    renderStepNode(makeNode({ isInitial: true }));
    expect(screen.getByText('Start')).toBeDefined();
  });

  it('does not render "Start" tag when isInitial=false', () => {
    renderStepNode(makeNode({ isInitial: false }));
    expect(screen.queryByText('Start')).toBeNull();
  });

  it('renders "End" tag when isTerminal=true', () => {
    renderStepNode(makeNode({ isTerminal: true }));
    expect(screen.getByText('End')).toBeDefined();
  });

  it('does not render "End" tag when isTerminal=false', () => {
    renderStepNode(makeNode({ isTerminal: false }));
    expect(screen.queryByText('End')).toBeNull();
  });

  it('does not render Start or End tags for a plain node', () => {
    renderStepNode(makeNode({ isInitial: false, isTerminal: false }));
    expect(screen.queryByText('Start')).toBeNull();
    expect(screen.queryByText('End')).toBeNull();
  });
});
