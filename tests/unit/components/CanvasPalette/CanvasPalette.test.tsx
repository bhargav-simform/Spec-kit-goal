import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { CanvasPalette } from '@components/CanvasPalette';

// fireEvent.dragStart doesn't fully populate dataTransfer, so we use a mock
function fireDragStartWithTransfer(element: Element, _stepType: string) {
  const dataTransfer: Partial<DataTransfer> = { setData: vi.fn(), effectAllowed: 'move' };
  Object.defineProperty(dataTransfer, 'effectAllowed', { writable: true, value: 'move' });
  fireEvent.dragStart(element, { dataTransfer });
  return dataTransfer as DataTransfer & { setData: ReturnType<typeof vi.fn> };
}

describe('CanvasPalette', () => {
  it('renders all 4 step-type cards', () => {
    render(<CanvasPalette />);
    expect(screen.getByText('Info')).toBeDefined();
    expect(screen.getByText('Form')).toBeDefined();
    expect(screen.getByText('Confirmation')).toBeDefined();
    expect(screen.getByText('Approval')).toBeDefined();
  });

  it('each card is in a list item (role=listitem)', () => {
    render(<CanvasPalette />);
    const items = screen.getAllByRole('listitem');
    expect(items).toHaveLength(4);
  });

  it('drag-start on Info card sets stepType="info" in dataTransfer', () => {
    render(<CanvasPalette />);
    const draggables = document.querySelectorAll('[draggable="true"]');
    const infoDraggable = draggables[0];
    const dt = fireDragStartWithTransfer(infoDraggable, 'info');
    expect((dt.setData as ReturnType<typeof vi.fn>).mock.calls[0]).toEqual(['stepType', 'info']);
  });

  it('drag-start on Form card sets stepType="form" in dataTransfer', () => {
    render(<CanvasPalette />);
    const draggables = document.querySelectorAll('[draggable="true"]');
    const formDraggable = draggables[1];
    const dt = fireDragStartWithTransfer(formDraggable, 'form');
    expect((dt.setData as ReturnType<typeof vi.fn>).mock.calls[0]).toEqual(['stepType', 'form']);
  });

  it('drag-start on Confirmation card sets stepType="confirmation" in dataTransfer', () => {
    render(<CanvasPalette />);
    const draggables = document.querySelectorAll('[draggable="true"]');
    const dt = fireDragStartWithTransfer(draggables[2], 'confirmation');
    expect((dt.setData as ReturnType<typeof vi.fn>).mock.calls[0]).toEqual([
      'stepType',
      'confirmation',
    ]);
  });

  it('drag-start on Approval card sets stepType="approval" in dataTransfer', () => {
    render(<CanvasPalette />);
    const draggables = document.querySelectorAll('[draggable="true"]');
    const dt = fireDragStartWithTransfer(draggables[3], 'approval');
    expect((dt.setData as ReturnType<typeof vi.fn>).mock.calls[0]).toEqual([
      'stepType',
      'approval',
    ]);
  });

  it('has accessible aria-label on each draggable item', () => {
    render(<CanvasPalette />);
    expect(screen.getByLabelText('Drag to add Info step')).toBeDefined();
    expect(screen.getByLabelText('Drag to add Form step')).toBeDefined();
    expect(screen.getByLabelText('Drag to add Confirmation step')).toBeDefined();
    expect(screen.getByLabelText('Drag to add Approval step')).toBeDefined();
  });
});
