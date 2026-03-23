import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { WorkflowReactContext } from '@workflow/context/WorkflowContext';
import { WorkflowStepper } from '@components/WorkflowStepper';
import type { WorkflowContextValue, WorkflowSchema } from '@workflow/types';

const testSchema: WorkflowSchema = {
  id: 'test',
  initialStep: 's1',
  steps: [
    { id: 's1', type: 'form', label: 'Step One', transitions: [{ target: 's2' }] },
    { id: 's2', type: 'form', label: 'Step Two', transitions: [{ target: 's3' }] },
    { id: 's3', type: 'form', label: 'Step Three', terminal: true, transitions: [] },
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

describe('WorkflowStepper', () => {
  it('renders all step labels from the schema', () => {
    render(
      <WorkflowReactContext.Provider value={makeMockContext()}>
        <WorkflowStepper />
      </WorkflowReactContext.Provider>,
    );
    expect(screen.getByText('Step One')).toBeInTheDocument();
    expect(screen.getByText('Step Two')).toBeInTheDocument();
    expect(screen.getByText('Step Three')).toBeInTheDocument();
  });

  it('shows completed steps as finish when in history', () => {
    const { container } = render(
      <WorkflowReactContext.Provider
        value={makeMockContext({ history: ['s1'], currentStepId: 's2' })}
      >
        <WorkflowStepper />
      </WorkflowReactContext.Provider>,
    );
    // Ant Design Steps uses data-node-key or specific CSS classes for finish status
    const finishedSteps = container.querySelectorAll('.ant-steps-item-finish');
    expect(finishedSteps.length).toBeGreaterThanOrEqual(1);
  });

  it('shows the active step with process class', () => {
    const { container } = render(
      <WorkflowReactContext.Provider
        value={makeMockContext({ currentStepId: 's2', history: ['s1'] })}
      >
        <WorkflowStepper />
      </WorkflowReactContext.Provider>,
    );
    const processSteps = container.querySelectorAll('.ant-steps-item-process');
    expect(processSteps.length).toBeGreaterThanOrEqual(1);
  });

  it('shows future steps as wait', () => {
    const { container } = render(
      <WorkflowReactContext.Provider value={makeMockContext()}>
        <WorkflowStepper />
      </WorkflowReactContext.Provider>,
    );
    const waitSteps = container.querySelectorAll('.ant-steps-item-wait');
    expect(waitSteps.length).toBeGreaterThanOrEqual(1);
  });

  it('has accessible aria-label', () => {
    render(
      <WorkflowReactContext.Provider value={makeMockContext()}>
        <WorkflowStepper />
      </WorkflowReactContext.Provider>,
    );
    expect(screen.getByRole('navigation')).toBeInTheDocument();
  });
});
