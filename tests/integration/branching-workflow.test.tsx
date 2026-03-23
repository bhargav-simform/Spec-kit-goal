import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { WorkflowProvider } from '@workflow/context/WorkflowProvider';
import { WorkflowRenderer } from '@components/WorkflowRenderer';
import { WorkflowNav } from '@components/WorkflowNav';
import { createDefaultRegistry } from '@workflow/registry/defaultRegistry';
import type { WorkflowSchema } from '@workflow/types';

const branchingSchema: WorkflowSchema = {
  id: 'branching-integration',
  initialStep: 'start',
  steps: [
    {
      id: 'start',
      type: 'form',
      label: 'Account Type',
      metadata: {
        fields: [
          {
            name: 'role',
            label: 'Role',
            fieldType: 'select',
            required: false,
            options: [
              { label: 'Admin', value: 'admin' },
              { label: 'User', value: 'user' },
            ],
          },
        ],
      },
      transitions: [
        {
          target: 'admin-step',
          condition: (state) =>
            (state as Record<string, Record<string, unknown>>)['start']?.['role'] === 'admin',
        },
        { target: 'user-step' },
      ],
    },
    {
      id: 'admin-step',
      type: 'info',
      label: 'Admin Setup',
      metadata: { content: 'Admin path content' },
      transitions: [{ target: 'done' }],
    },
    {
      id: 'user-step',
      type: 'info',
      label: 'User Setup',
      metadata: { content: 'User path content' },
      transitions: [{ target: 'done' }],
    },
    {
      id: 'done',
      type: 'info',
      label: 'Done',
      metadata: { content: 'All done!' },
      terminal: true,
      transitions: [],
    },
  ],
};

function renderBranching(onComplete = vi.fn()) {
  const registry = createDefaultRegistry();
  return render(
    <WorkflowProvider schema={branchingSchema} registry={registry} onComplete={onComplete}>
      <WorkflowRenderer />
      <WorkflowNav />
    </WorkflowProvider>,
  );
}

describe('Branching workflow integration', () => {
  it('renders start step on mount', () => {
    renderBranching();
    expect(screen.getByText('Account Type')).toBeInTheDocument();
  });

  it('defaults to user-step branch (fallback transition)', async () => {
    const user = userEvent.setup();
    renderBranching();
    await user.click(screen.getByRole('button', { name: /Go to next step/i }));
    expect(screen.getByText('User Setup')).toBeInTheDocument();
  });

  it('can navigate back from user-step to start', async () => {
    const user = userEvent.setup();
    renderBranching();
    await user.click(screen.getByRole('button', { name: /Go to next step/i }));
    await user.click(screen.getByRole('button', { name: /Go to previous step/i }));
    expect(screen.getByText('Account Type')).toBeInTheDocument();
  });

  it('completes via user path with onComplete callback', async () => {
    const onComplete = vi.fn();
    const user = userEvent.setup();
    renderBranching(onComplete);
    // start → user-step (default branch)
    await user.click(screen.getByRole('button', { name: /Go to next step/i }));
    // user-step → done
    await user.click(screen.getByRole('button', { name: /Go to next step/i }));
    // done (terminal) → finish
    await user.click(screen.getByRole('button', { name: /Finish workflow/i }));
    expect(onComplete).toHaveBeenCalledTimes(1);
  });
});
