import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi } from 'vitest';
import { ApprovalPanel } from '@components/CanvasPropertyPanel/panels/ApprovalPanel';

describe('ApprovalPanel', () => {
  it('renders the question in the input', () => {
    render(
      <ApprovalPanel
        metadata={{ type: 'approval', question: 'Approve this?' }}
        onChange={vi.fn()}
      />,
    );
    const input = screen.getByLabelText('Approval question') as HTMLInputElement;
    expect(input.value).toBe('Approve this?');
  });

  it('renders empty input when question is empty', () => {
    render(<ApprovalPanel metadata={{ type: 'approval', question: '' }} onChange={vi.fn()} />);
    const input = screen.getByLabelText('Approval question') as HTMLInputElement;
    expect(input.value).toBe('');
  });

  it('fires onChange with updated metadata on input', async () => {
    const onChange = vi.fn();
    render(<ApprovalPanel metadata={{ type: 'approval', question: '' }} onChange={onChange} />);
    const input = screen.getByLabelText('Approval question');
    await userEvent.type(input, 'Ok?');
    expect(onChange).toHaveBeenCalled();
    const lastCall = onChange.mock.calls[onChange.mock.calls.length - 1][0];
    expect(lastCall.type).toBe('approval');
    expect(typeof lastCall.question).toBe('string');
  });
});
