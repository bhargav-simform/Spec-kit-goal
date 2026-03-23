import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { WorkflowReactContext } from '@workflow/context/WorkflowContext';
import { WorkflowRenderer } from '@components/WorkflowRenderer';
import { ComponentRegistry } from '@workflow/registry/ComponentRegistry';
import type { WorkflowContextValue, WorkflowSchema, StepComponentProps } from '@workflow/types';

// ── Helpers ────────────────────────────────────────────────────────────────────

const testSchema: WorkflowSchema = {
  id: 'test',
  initialStep: 's1',
  steps: [
    { id: 's1', type: 'info', label: 'Step 1', transitions: [{ target: 's2' }] },
    { id: 's2', type: 'form', label: 'Step 2', terminal: true, transitions: [] },
  ],
};

function makeMockContext(
  overrides: Partial<WorkflowContextValue> = {},
  registry = new ComponentRegistry(),
): WorkflowContextValue {
  return {
    schema: testSchema,
    registry,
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

function renderWithContext(contextValue: WorkflowContextValue) {
  return render(
    <WorkflowReactContext.Provider value={contextValue}>
      <WorkflowRenderer />
    </WorkflowReactContext.Provider>,
  );
}

// ── Tests ─────────────────────────────────────────────────────────────────────

describe('WorkflowRenderer', () => {
  it('renders the registered component for the current step type', () => {
    const registry = new ComponentRegistry();
    const InfoMock = (_props: StepComponentProps) => <div data-testid="info-mock">InfoStep</div>;
    registry.register('info', InfoMock);

    renderWithContext(makeMockContext({}, registry));
    expect(screen.getByTestId('info-mock')).toBeInTheDocument();
  });

  it('renders FallbackStep when the step type is not registered', () => {
    const registry = new ComponentRegistry();
    // 'info' type NOT registered — FallbackStep should render
    renderWithContext(makeMockContext({}, registry));
    expect(screen.getByText(/Unregistered Step Type/i)).toBeInTheDocument();
  });

  it('FallbackStep displays the unregistered type name', () => {
    const registry = new ComponentRegistry();
    renderWithContext(makeMockContext({}, registry));
    // There may be multiple elements mentioning the type name in the FallbackStep
    const matches = screen.getAllByText(/"info"/i);
    expect(matches.length).toBeGreaterThan(0);
  });

  it('does not crash when an unregistered type is encountered', () => {
    const registry = new ComponentRegistry();
    const ctx = makeMockContext(
      {
        currentStep: {
          id: 's1',
          type: 'totally-unknown-type',
          label: 'Unknown',
          transitions: [],
        },
      },
      registry,
    );
    expect(() => renderWithContext(ctx)).not.toThrow();
  });

  it('passes correct props to the registered component', () => {
    const registry = new ComponentRegistry();
    const receivedProps: StepComponentProps[] = [];
    const SpyMock = (props: StepComponentProps) => {
      receivedProps.push(props);
      return <div data-testid="spy" />;
    };
    registry.register('info', SpyMock);
    const ctx = makeMockContext({ workflowState: { s1: { foo: 'bar' } } }, registry);
    renderWithContext(ctx);
    expect(receivedProps[0].definition.id).toBe('s1');
    expect(receivedProps[0].workflowState).toEqual({ s1: { foo: 'bar' } });
  });
});
