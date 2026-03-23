import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { WorkflowProvider } from '@workflow/context/WorkflowProvider';
import { WorkflowRenderer } from '@components/WorkflowRenderer';
import { WorkflowNav } from '@components/WorkflowNav';
import { createDefaultRegistry } from '@workflow/registry/defaultRegistry';
import type { WorkflowSchema } from '@workflow/types';

const linearSchema: WorkflowSchema = {
  id: 'linear-integration',
  initialStep: 'step-1',
  steps: [
    {
      id: 'step-1',
      type: 'info',
      label: 'Welcome',
      metadata: { content: 'Welcome to the test workflow' },
      transitions: [{ target: 'step-2' }],
    },
    {
      id: 'step-2',
      type: 'form',
      label: 'User Info',
      metadata: {
        fields: [{ name: 'name', label: 'Name', fieldType: 'text', required: false }],
      },
      transitions: [{ target: 'step-3' }],
    },
    {
      id: 'step-3',
      type: 'info',
      label: 'Done',
      metadata: { content: 'Thank you!', resultStatus: 'success' },
      terminal: true,
      transitions: [],
    },
  ],
};

function renderWorkflow(onComplete = vi.fn()) {
  const registry = createDefaultRegistry();
  return render(
    <WorkflowProvider schema={linearSchema} registry={registry} onComplete={onComplete}>
      <WorkflowRenderer />
      <WorkflowNav />
    </WorkflowProvider>,
  );
}

describe('Linear workflow integration', () => {
  it('renders the first step on mount', () => {
    renderWorkflow();
    expect(screen.getByText('Welcome to the test workflow')).toBeInTheDocument();
  });

  it('advances to step 2 when Next is clicked', async () => {
    const user = userEvent.setup();
    renderWorkflow();
    await user.click(screen.getByRole('button', { name: /Go to next step/i }));
    expect(screen.getByText('User Info')).toBeInTheDocument();
  });

  it('goes back to step 1 when Back is clicked from step 2', async () => {
    const user = userEvent.setup();
    renderWorkflow();
    await user.click(screen.getByRole('button', { name: /Go to next step/i }));
    await user.click(screen.getByRole('button', { name: /Go to previous step/i }));
    expect(screen.getByText('Welcome to the test workflow')).toBeInTheDocument();
  });

  it('advances through all steps and calls onComplete on terminal step', async () => {
    const onComplete = vi.fn();
    const user = userEvent.setup();
    renderWorkflow(onComplete);
    // Step 1 → 2
    await user.click(screen.getByRole('button', { name: /Go to next step/i }));
    // Step 2 → 3 (terminal)
    await user.click(screen.getByRole('button', { name: /Go to next step/i }));
    // On terminal step — Finish button
    await user.click(screen.getByRole('button', { name: /Finish workflow/i }));
    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  it('shows Back button on step 2', async () => {
    const user = userEvent.setup();
    renderWorkflow();
    await user.click(screen.getByRole('button', { name: /Go to next step/i }));
    expect(screen.getByRole('button', { name: /Go to previous step/i })).toBeInTheDocument();
  });
});
