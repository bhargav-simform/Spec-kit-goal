import { render, screen } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { SchemaPreview } from '@components/SchemaPreview';

const MOCK_SCHEMA = { id: 'test', initialStep: 's1', steps: [] };

describe('SchemaPreview', () => {
  it('renders formatted JSON when schema is provided', () => {
    render(<SchemaPreview schema={MOCK_SCHEMA} validationErrors={[]} visible onToggle={vi.fn()} />);
    // The JSON content should include the schema id
    expect(screen.getByText(/"id": "test"/)).toBeDefined();
  });

  it('renders "Invalid" notice when schema is null', () => {
    render(<SchemaPreview schema={null} validationErrors={[]} visible onToggle={vi.fn()} />);
    expect(screen.getByText(/invalid/i)).toBeDefined();
  });

  it('renders an Alert for each validation error', () => {
    render(
      <SchemaPreview
        schema={null}
        validationErrors={['Error one', 'Error two']}
        visible
        onToggle={vi.fn()}
      />,
    );
    expect(screen.getByText('Error one')).toBeDefined();
    expect(screen.getByText('Error two')).toBeDefined();
  });

  it('renders the Schema Preview collapse panel', () => {
    render(
      <SchemaPreview
        schema={MOCK_SCHEMA}
        validationErrors={[]}
        visible={false}
        onToggle={vi.fn()}
      />,
    );
    expect(screen.getByText('Schema Preview')).toBeDefined();
  });
});
