import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi } from 'vitest';
import { InfoPanel } from '@components/CanvasPropertyPanel/panels/InfoPanel';

describe('InfoPanel', () => {
  it('renders the content in the textarea', () => {
    const onChange = vi.fn();
    render(<InfoPanel metadata={{ type: 'info', content: 'Hello world' }} onChange={onChange} />);
    const ta = screen.getByLabelText('Info content') as HTMLTextAreaElement;
    expect(ta.value).toBe('Hello world');
  });

  it('renders an empty textarea when content is empty', () => {
    render(<InfoPanel metadata={{ type: 'info', content: '' }} onChange={vi.fn()} />);
    const ta = screen.getByLabelText('Info content') as HTMLTextAreaElement;
    expect(ta.value).toBe('');
  });

  it('fires onChange with updated metadata on input', async () => {
    const onChange = vi.fn();
    render(<InfoPanel metadata={{ type: 'info', content: '' }} onChange={onChange} />);
    const ta = screen.getByLabelText('Info content');
    await userEvent.type(ta, 'Hi');
    expect(onChange).toHaveBeenCalled();
    const lastCall = onChange.mock.calls[onChange.mock.calls.length - 1][0];
    expect(lastCall.type).toBe('info');
    expect(typeof lastCall.content).toBe('string');
  });
});
