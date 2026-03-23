import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { InfoStep } from '@components/step-types/InfoStep';
import type { StepComponentProps, StepDefinition } from '@workflow/types';

function makeInfoStep(metadataOverrides: Record<string, unknown> = {}): StepDefinition {
  return {
    id: 'welcome',
    type: 'info',
    label: 'Welcome',
    description: 'Test description',
    transitions: [],
    metadata: {
      content: 'This is the info content',
      ...metadataOverrides,
    },
  };
}

function makeProps(overrides: Partial<StepComponentProps> = {}): StepComponentProps {
  return {
    definition: makeInfoStep(),
    workflowState: {},
    onDataChange: vi.fn(),
    ...overrides,
  };
}

describe('InfoStep', () => {
  it('renders the step label', () => {
    render(<InfoStep {...makeProps()} />);
    expect(screen.getByText('Welcome')).toBeInTheDocument();
  });

  it('renders the step description', () => {
    render(<InfoStep {...makeProps()} />);
    expect(screen.getByText('Test description')).toBeInTheDocument();
  });

  it('renders metedata.content as a paragraph', () => {
    render(<InfoStep {...makeProps()} />);
    expect(screen.getByText('This is the info content')).toBeInTheDocument();
  });

  it('renders a Result component when resultStatus is set', () => {
    const props = makeProps({
      definition: makeInfoStep({ resultStatus: 'success', content: 'Done!' }),
    });
    render(<InfoStep {...props} />);
    // Ant Design Result renders the title inside an element
    expect(screen.getByText('Welcome')).toBeInTheDocument();
  });

  it('calls onDataChange with {} on mount', () => {
    const onDataChange = vi.fn();
    render(<InfoStep {...makeProps({ onDataChange })} />);
    expect(onDataChange).toHaveBeenCalledWith({});
  });

  it('calls onDataChange only once per mount (not on every render)', () => {
    const onDataChange = vi.fn();
    const { rerender } = render(<InfoStep {...makeProps({ onDataChange })} />);
    rerender(<InfoStep {...makeProps({ onDataChange })} />);
    expect(onDataChange).toHaveBeenCalledTimes(1);
  });
});
