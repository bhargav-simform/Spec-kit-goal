import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { FormStep } from '@components/step-types/FormStep';
import type { StepComponentProps, StepDefinition } from '@workflow/types';

function makeFormStep(fields: unknown[] = []): StepDefinition {
  return {
    id: 'form-step',
    type: 'form',
    label: 'Form Step',
    description: 'Fill in the form',
    transitions: [],
    metadata: { fields },
  };
}

function makeProps(overrides: Partial<StepComponentProps> = {}): StepComponentProps {
  return {
    definition: makeFormStep([
      { name: 'username', label: 'Username', fieldType: 'text', required: true },
    ]),
    workflowState: {},
    onDataChange: vi.fn(),
    ...overrides,
  };
}

describe('FormStep', () => {
  it('renders the step label', () => {
    render(<FormStep {...makeProps()} />);
    expect(screen.getByText('Form Step')).toBeInTheDocument();
  });

  it('renders a text field', () => {
    render(<FormStep {...makeProps()} />);
    expect(screen.getByLabelText('Username')).toBeInTheDocument();
  });

  it('renders an email field', () => {
    const props = makeProps({
      definition: makeFormStep([
        { name: 'email', label: 'Email', fieldType: 'email', required: true },
      ]),
    });
    render(<FormStep {...props} />);
    expect(screen.getByLabelText('Email')).toBeInTheDocument();
  });

  it('renders a select field', () => {
    const props = makeProps({
      definition: makeFormStep([
        {
          name: 'role',
          label: 'Role',
          fieldType: 'select',
          options: [{ label: 'Admin', value: 'admin' }],
        },
      ]),
    });
    render(<FormStep {...props} />);
    expect(screen.getByText('Role')).toBeInTheDocument();
  });

  it('renders a radio field with options', () => {
    const props = makeProps({
      definition: makeFormStep([
        {
          name: 'choice',
          label: 'Your Choice',
          fieldType: 'radio',
          options: [
            { label: 'Option A', value: 'a' },
            { label: 'Option B', value: 'b' },
          ],
        },
      ]),
    });
    render(<FormStep {...props} />);
    expect(screen.getByText('Option A')).toBeInTheDocument();
    expect(screen.getByText('Option B')).toBeInTheDocument();
  });

  it('renders a textarea field', () => {
    const props = makeProps({
      definition: makeFormStep([{ name: 'bio', label: 'Bio', fieldType: 'textarea' }]),
    });
    render(<FormStep {...props} />);
    expect(screen.getByRole('textbox')).toBeInTheDocument();
  });

  it('pre-populates from workflowState', () => {
    const props = makeProps({
      workflowState: { 'form-step': { username: 'johndoe' } },
    });
    render(<FormStep {...props} />);
    expect(screen.getByDisplayValue('johndoe')).toBeInTheDocument();
  });

  it('calls onDataChange when a field value changes', async () => {
    const onDataChange = vi.fn();
    const user = userEvent.setup();
    render(<FormStep {...makeProps({ onDataChange })} />);
    const input = screen.getByLabelText('Username');
    await user.type(input, 'hello');
    expect(onDataChange).toHaveBeenCalled();
  });
});
