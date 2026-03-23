import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { WorkflowReactContext } from '@workflow/context/WorkflowContext';
import { ConfirmationStep } from '@components/step-types/ConfirmationStep';
import type { WorkflowContextValue, WorkflowSchema, StepDefinition } from '@workflow/types';

const testSchema: WorkflowSchema = {
  id: 'test',
  initialStep: 'collect',
  steps: [
    { id: 'collect', type: 'form', label: 'Collect', transitions: [{ target: 'review' }] },
    { id: 'review', type: 'confirmation', label: 'Review', terminal: true, transitions: [] },
  ],
};

const confirmationStep: StepDefinition = {
  id: 'review',
  type: 'confirmation',
  label: 'Review Your Info',
  transitions: [],
  terminal: true,
  metadata: {
    sections: [
      {
        title: 'Personal Details',
        fields: [{ label: 'First Name', stepId: 'collect', fieldKey: 'firstName' }],
      },
    ],
    confirmLabel: 'Complete',
  },
};

function makeContext(
  workflowState: Record<string, Record<string, unknown>> = {},
): WorkflowContextValue {
  const advance = vi.fn();
  return {
    schema: testSchema,
    registry: { register: vi.fn(), get: vi.fn(), has: vi.fn(), unregister: vi.fn(), list: vi.fn() },
    currentStepId: 'review',
    currentStep: confirmationStep,
    workflowState,
    history: ['collect'],
    canAdvance: true,
    canGoBack: true,
    updateStepData: vi.fn(),
    advance,
    goBack: vi.fn(),
  };
}

describe('ConfirmationStep', () => {
  it('renders the step label', () => {
    render(
      <WorkflowReactContext.Provider value={makeContext()}>
        <ConfirmationStep definition={confirmationStep} workflowState={{}} onDataChange={vi.fn()} />
      </WorkflowReactContext.Provider>,
    );
    expect(screen.getByText('Review Your Info')).toBeInTheDocument();
  });

  it('renders section title', () => {
    render(
      <WorkflowReactContext.Provider value={makeContext()}>
        <ConfirmationStep
          definition={confirmationStep}
          workflowState={{ collect: { firstName: 'Alice' } }}
          onDataChange={vi.fn()}
        />
      </WorkflowReactContext.Provider>,
    );
    expect(screen.getByText('Personal Details')).toBeInTheDocument();
  });

  it('renders field values from workflowState', () => {
    render(
      <WorkflowReactContext.Provider value={makeContext({ collect: { firstName: 'Alice' } })}>
        <ConfirmationStep
          definition={confirmationStep}
          workflowState={{ collect: { firstName: 'Alice' } }}
          onDataChange={vi.fn()}
        />
      </WorkflowReactContext.Provider>,
    );
    expect(screen.getByText('Alice')).toBeInTheDocument();
  });

  it('renders dash for missing workflowState keys', () => {
    render(
      <WorkflowReactContext.Provider value={makeContext({})}>
        <ConfirmationStep definition={confirmationStep} workflowState={{}} onDataChange={vi.fn()} />
      </WorkflowReactContext.Provider>,
    );
    expect(screen.getByText('—')).toBeInTheDocument();
  });

  it('calls advance() when Confirm button is clicked', async () => {
    const ctx = makeContext({ collect: { firstName: 'Alice' } });
    const user = userEvent.setup();
    render(
      <WorkflowReactContext.Provider value={ctx}>
        <ConfirmationStep
          definition={confirmationStep}
          workflowState={{ collect: { firstName: 'Alice' } }}
          onDataChange={vi.fn()}
        />
      </WorkflowReactContext.Provider>,
    );
    await user.click(screen.getByText('Complete'));
    expect(ctx.advance).toHaveBeenCalledTimes(1);
  });

  it('uses custom confirmLabel from metadata', () => {
    render(
      <WorkflowReactContext.Provider value={makeContext()}>
        <ConfirmationStep definition={confirmationStep} workflowState={{}} onDataChange={vi.fn()} />
      </WorkflowReactContext.Provider>,
    );
    expect(screen.getByText('Complete')).toBeInTheDocument();
  });
});
