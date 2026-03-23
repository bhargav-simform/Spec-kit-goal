import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi } from 'vitest';
import { CanvasPropertyPanel } from '@components/CanvasPropertyPanel';
import type { CanvasNode } from '@canvas/types';

function makeNode(overrides: Partial<CanvasNode> = {}): CanvasNode {
  return {
    id: 'node-1',
    type: 'info',
    label: 'My Step',
    position: { x: 0, y: 0 },
    metadata: { type: 'info', content: '' },
    isInitial: false,
    isTerminal: false,
    ...overrides,
  };
}

function renderPanel(
  node: CanvasNode | null = makeNode(),
  overrides: Partial<{
    onUpdateNode: (id: string, patch: Partial<CanvasNode>) => void;
    onSetInitial: (id: string) => void;
    onToggleTerminal: (id: string) => void;
    onDeleteNode: (id: string) => void;
  }> = {},
) {
  return render(
    <CanvasPropertyPanel
      selectedNode={node}
      allNodeIds={['node-1', 'node-2']}
      onUpdateNode={overrides.onUpdateNode ?? vi.fn()}
      onSetInitial={overrides.onSetInitial ?? vi.fn()}
      onToggleTerminal={overrides.onToggleTerminal ?? vi.fn()}
      onDeleteNode={overrides.onDeleteNode ?? vi.fn()}
    />,
  );
}

describe('CanvasPropertyPanel', () => {
  it('renders "Select a node" message when no node selected', () => {
    renderPanel(null);
    expect(screen.getByText(/select a node/i)).toBeDefined();
  });

  it('renders label input with the node label value', () => {
    renderPanel(makeNode({ label: 'My Step' }));
    const input = screen.getByLabelText('Step label') as HTMLInputElement;
    expect(input.value).toBe('My Step');
  });

  it('renders type select with the node type', () => {
    renderPanel(makeNode({ type: 'form', metadata: { type: 'form', fields: [] } }));
    // Ant Design Select renders the selected value as visible text
    expect(screen.getByText('Form')).toBeDefined();
  });

  it('"Mark as Terminal" Switch is present', () => {
    renderPanel(makeNode());
    expect(screen.getByLabelText('Mark as Terminal')).toBeDefined();
  });

  it('Switch fires onToggleTerminal when clicked', async () => {
    const onToggleTerminal = vi.fn();
    renderPanel(makeNode({ id: 'node-x' }), { onToggleTerminal });
    const toggle = screen.getByLabelText('Mark as Terminal');
    await userEvent.click(toggle);
    expect(onToggleTerminal).toHaveBeenCalledWith('node-x');
  });

  it('Switch is checked when node isTerminal=true', () => {
    renderPanel(makeNode({ isTerminal: true }));
    const toggle = screen.getByLabelText('Mark as Terminal');
    // Ant Design Switch sets aria-checked on the button
    expect(toggle.getAttribute('aria-checked')).toBe('true');
  });

  it('delete button fires onDeleteNode', async () => {
    const onDeleteNode = vi.fn();
    renderPanel(makeNode({ id: 'del-id', label: 'My Step' }), { onDeleteNode });
    const btn = screen.getByRole('button', { name: /delete step my step/i });
    await userEvent.click(btn);
    expect(onDeleteNode).toHaveBeenCalledWith('del-id');
  });

  it('"Set as Start" button is shown when node is not initial', () => {
    renderPanel(makeNode({ isInitial: false }));
    expect(screen.getByRole('button', { name: /set as start/i })).toBeDefined();
  });

  it('"Set as Start" button fires onSetInitial', async () => {
    const onSetInitial = vi.fn();
    renderPanel(makeNode({ id: 'node-s', isInitial: false }), { onSetInitial });
    const btn = screen.getByRole('button', { name: /set as start/i });
    await userEvent.click(btn);
    expect(onSetInitial).toHaveBeenCalledWith('node-s');
  });

  it('shows "This is the Start step" text when node isInitial=true', () => {
    renderPanel(makeNode({ isInitial: true }));
    expect(screen.getByText(/this is the start step/i)).toBeDefined();
  });
});
