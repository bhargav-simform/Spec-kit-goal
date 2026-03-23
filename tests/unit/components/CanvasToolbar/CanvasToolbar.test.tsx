import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi } from 'vitest';
import { CanvasToolbar } from '@components/CanvasToolbar';
import type { WorkflowSchema } from '@workflow/types';

const MOCK_SCHEMA: WorkflowSchema = {
  id: 'test',
  initialStep: 'step-1',
  steps: [{ id: 'step-1', type: 'info', label: 'Info', transitions: [], terminal: true }],
};

function renderToolbar(overrides: Partial<Parameters<typeof CanvasToolbar>[0]> = {}) {
  return render(
    <CanvasToolbar
      canUndo={false}
      canRedo={false}
      onUndo={vi.fn()}
      onRedo={vi.fn()}
      currentSchema={MOCK_SCHEMA}
      validationErrors={[]}
      onExportJson={vi.fn()}
      onImportJson={vi.fn()}
      onRunWorkflow={vi.fn()}
      onClear={vi.fn()}
      {...overrides}
    />,
  );
}

describe('CanvasToolbar', () => {
  it('Undo button is disabled when canUndo=false', () => {
    renderToolbar({ canUndo: false });
    const undoBtn = screen.getByLabelText('Undo');
    expect(undoBtn.closest('button')?.disabled).toBe(true);
  });

  it('Undo button is enabled when canUndo=true', () => {
    renderToolbar({ canUndo: true });
    const undoBtn = screen.getByLabelText('Undo');
    expect(undoBtn.closest('button')?.disabled).toBe(false);
  });

  it('Redo button is disabled when canRedo=false', () => {
    renderToolbar({ canRedo: false });
    const redoBtn = screen.getByLabelText('Redo');
    expect(redoBtn.closest('button')?.disabled).toBe(true);
  });

  it('Export button is disabled when validationErrors has entries', () => {
    renderToolbar({ validationErrors: ['Fix errors first'] });
    const exportBtn = screen.getByLabelText('Export JSON');
    expect(exportBtn.closest('button')?.disabled).toBe(true);
  });

  it('Export button is enabled when validationErrors is empty', () => {
    renderToolbar({ validationErrors: [] });
    const exportBtn = screen.getByLabelText('Export JSON');
    expect(exportBtn.closest('button')?.disabled).toBe(false);
  });

  it('Run Workflow button is disabled when currentSchema=null', () => {
    renderToolbar({ currentSchema: null });
    const runBtn = screen.getByLabelText('Run Workflow');
    expect(runBtn.closest('button')?.disabled).toBe(true);
  });

  it('Run Workflow button is enabled when currentSchema is set', () => {
    renderToolbar({ currentSchema: MOCK_SCHEMA });
    const runBtn = screen.getByLabelText('Run Workflow');
    expect(runBtn.closest('button')?.disabled).toBe(false);
  });

  it('Export button fires onExportJson when clicked', async () => {
    const onExportJson = vi.fn();
    renderToolbar({ onExportJson, validationErrors: [] });
    await userEvent.click(screen.getByLabelText('Export JSON'));
    expect(onExportJson).toHaveBeenCalledOnce();
  });

  it('Clear button fires onClear', async () => {
    const onClear = vi.fn();
    renderToolbar({ onClear });
    await userEvent.click(screen.getByLabelText('Clear canvas'));
    expect(onClear).toHaveBeenCalledOnce();
  });
});
