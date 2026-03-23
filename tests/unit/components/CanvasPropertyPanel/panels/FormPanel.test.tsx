import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi } from 'vitest';
import { FormPanel } from '@components/CanvasPropertyPanel/panels/FormPanel';
import type { FormNodeMetadata } from '@canvas/types';

describe('FormPanel', () => {
  it('shows "No fields" empty state when fields is empty', () => {
    render(<FormPanel metadata={{ type: 'form', fields: [] }} onChange={vi.fn()} />);
    expect(screen.getByText(/no fields/i)).toBeDefined();
  });

  it('"Add Field" button appends an empty row', async () => {
    const onChange = vi.fn();
    render(<FormPanel metadata={{ type: 'form', fields: [] }} onChange={onChange} />);
    await userEvent.click(screen.getByRole('button', { name: /add field/i }));
    expect(onChange).toHaveBeenCalledOnce();
    const updated = onChange.mock.calls[0][0] as FormNodeMetadata;
    expect(updated.fields).toHaveLength(1);
    expect(updated.fields[0].name).toBe('');
  });

  it('trash button removes the correct row', async () => {
    const onChange = vi.fn();
    const initialFields = [
      { name: 'a', label: 'A', fieldType: 'text' as const },
      { name: 'b', label: 'B', fieldType: 'email' as const },
    ];
    render(<FormPanel metadata={{ type: 'form', fields: initialFields }} onChange={onChange} />);
    const removeButtons = screen.getAllByRole('button', { name: /remove field/i });
    await userEvent.click(removeButtons[0]);
    const updated = onChange.mock.calls[0][0] as FormNodeMetadata;
    expect(updated.fields).toHaveLength(1);
    expect(updated.fields[0].name).toBe('b');
  });

  it('fires onChange when a field name is typed', async () => {
    const onChange = vi.fn();
    render(
      <FormPanel
        metadata={{ type: 'form', fields: [{ name: '', label: '', fieldType: 'text' }] }}
        onChange={onChange}
      />,
    );
    const nameInput = screen.getByLabelText('Field 1 name');
    await userEvent.type(nameInput, 'x');
    expect(onChange).toHaveBeenCalled();
    const updated = onChange.mock.calls[0][0] as FormNodeMetadata;
    expect(updated.fields[0].name).toBe('x');
  });
});
