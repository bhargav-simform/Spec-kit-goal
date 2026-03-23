import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { WorkflowReactContext } from '@workflow/context/WorkflowContext';
import { WorkflowNav } from '@components/WorkflowNav';
import type { WorkflowContextValue, WorkflowSchema } from '@workflow/types';

const testSchema: WorkflowSchema = {
  id: 'test',
  initialStep: 's1',
  steps: [
    { id: 's1', type: 'form', label: 'Step 1', transitions: [{ target: 's2' }] },
    { id: 's2', type: 'form', label: 'Step 2', transitions: [{ target: 's3' }] },
    { id: 's3', type: 'form', label: 'Step 3', terminal: true, transitions: [] },
  ],
};

function makeMockContext(overrides: Partial<WorkflowContextValue> = {}): WorkflowContextValue {
  return {
    schema: testSchema,
    registry: { register: vi.fn(), get: vi.fn(), has: vi.fn(), unregister: vi.fn(), list: vi.fn() },
    currentStepId: 's1',
    currentStep: testSchema.steps[0],
    workflowState: {},
    history: [],
    canAdvance: true,
    canGoBack: false,
    updateStepData: vi.fn(),
    advance: vi.fn(),
    goBack: vi.fn(),
    ...overrides,
  };
}

function renderWithContext(ctx: WorkflowContextValue) {
  return render(
    <WorkflowReactContext.Provider value={ctx}>
      <WorkflowNav />
    </WorkflowReactContext.Provider>,
  );
}

describe('WorkflowNav', () => {
  it('hides Back button when canGoBack is false', () => {
    renderWithContext(makeMockContext({ canGoBack: false }));
    expect(screen.queryByText('Back')).not.toBeInTheDocument();
  });

  it('shows Back button when canGoBack is true', () => {
    renderWithContext(
      makeMockContext({ canGoBack: true, currentStepId: 's2', currentStep: testSchema.steps[1] }),
    );
    expect(screen.getByText('Back')).toBeInTheDocument();
  });

  it('shows Next button when not on terminal step', () => {
    renderWithContext(makeMockContext());
    expect(screen.getByText('Next')).toBeInTheDocument();
  });

  it('shows Finish button on terminal step', () => {
    renderWithContext(makeMockContext({ currentStep: testSchema.steps[2] }));
    expect(screen.getByText('Finish')).toBeInTheDocument();
  });

  it('Next button is disabled when canAdvance is false', () => {
    renderWithContext(makeMockContext({ canAdvance: false }));
    expect(screen.getByText('Next').closest('button')).toBeDisabled();
  });

  it('calls advance() when Next is clicked', async () => {
    const advance = vi.fn();
    const user = userEvent.setup();
    renderWithContext(makeMockContext({ advance }));
    await user.click(screen.getByText('Next'));
    expect(advance).toHaveBeenCalledTimes(1);
  });

  it('calls goBack() when Back is clicked', async () => {
    const goBack = vi.fn();
    const user = userEvent.setup();
    renderWithContext(
      makeMockContext({ canGoBack: true, goBack, currentStep: testSchema.steps[1] }),
    );
    await user.click(screen.getByText('Back'));
    expect(goBack).toHaveBeenCalledTimes(1);
  });

  it('Next/Finish button has an accessible aria-label', () => {
    renderWithContext(makeMockContext());
    const btn = screen.getByRole('button', { name: /Go to next step/i });
    expect(btn).toBeInTheDocument();
  });

  it('Back button has an accessible aria-label', () => {
    renderWithContext(makeMockContext({ canGoBack: true, currentStep: testSchema.steps[1] }));
    const btn = screen.getByRole('button', { name: /Go to previous step/i });
    expect(btn).toBeInTheDocument();
  });
});
