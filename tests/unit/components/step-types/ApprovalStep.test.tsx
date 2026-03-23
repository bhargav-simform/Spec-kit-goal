import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ApprovalStep } from '@components/step-types/ApprovalStep';
import type { StepDefinition } from '@workflow/types';

function makeApprovalStep(metaOverrides: Record<string, unknown> = {}): StepDefinition {
  return {
    id: 'approval',
    type: 'approval',
    label: 'Approval Required',
    description: 'Please approve or reject',
    transitions: [],
    terminal: true,
    metadata: {
      question: 'Do you approve this request?',
      showComment: false,
      ...metaOverrides,
    },
  };
}

describe('ApprovalStep', () => {
  it('renders the step label', () => {
    render(
      <ApprovalStep definition={makeApprovalStep()} workflowState={{}} onDataChange={vi.fn()} />,
    );
    expect(screen.getByText('Approval Required')).toBeInTheDocument();
  });

  it('renders the question text', () => {
    render(
      <ApprovalStep definition={makeApprovalStep()} workflowState={{}} onDataChange={vi.fn()} />,
    );
    expect(screen.getByText('Do you approve this request?')).toBeInTheDocument();
  });

  it('renders Approve and Reject radio options', () => {
    render(
      <ApprovalStep definition={makeApprovalStep()} workflowState={{}} onDataChange={vi.fn()} />,
    );
    expect(screen.getByText('Approve')).toBeInTheDocument();
    expect(screen.getByText('Reject')).toBeInTheDocument();
  });

  it('calls onDataChange with { approved: true } when Approve is clicked', async () => {
    const onDataChange = vi.fn();
    const user = userEvent.setup();
    render(
      <ApprovalStep
        definition={makeApprovalStep()}
        workflowState={{}}
        onDataChange={onDataChange}
      />,
    );
    await user.click(screen.getByText('Approve'));
    expect(onDataChange).toHaveBeenCalledWith({ approved: true });
  });

  it('calls onDataChange with { approved: false } when Reject is clicked', async () => {
    const onDataChange = vi.fn();
    const user = userEvent.setup();
    render(
      <ApprovalStep
        definition={makeApprovalStep()}
        workflowState={{}}
        onDataChange={onDataChange}
      />,
    );
    await user.click(screen.getByText('Reject'));
    expect(onDataChange).toHaveBeenCalledWith({ approved: false });
  });

  it('hides comment field when showComment is false', () => {
    render(
      <ApprovalStep
        definition={makeApprovalStep({ showComment: false })}
        workflowState={{}}
        onDataChange={vi.fn()}
      />,
    );
    expect(screen.queryByPlaceholderText('Add a comment (optional)')).not.toBeInTheDocument();
  });

  it('shows comment field when showComment is true', () => {
    render(
      <ApprovalStep
        definition={makeApprovalStep({ showComment: true })}
        workflowState={{}}
        onDataChange={vi.fn()}
      />,
    );
    expect(screen.getByPlaceholderText('Add a comment (optional)')).toBeInTheDocument();
  });
});
