import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import WorkflowPage from '../../../src/pages/WorkflowPage/WorkflowPage';

describe('WorkflowPage', () => {
  it('renders without crashing', () => {
    const { container } = render(<WorkflowPage />);
    expect(container.firstChild).not.toBeNull();
  });

  it('shows the workflow stepper navigation', () => {
    render(<WorkflowPage />);
    expect(screen.getByRole('navigation', { name: /workflow progress/i })).toBeInTheDocument();
  });

  it('shows the first step from the sample workflow', () => {
    render(<WorkflowPage />);
    // sampleWorkflow intro text (unique content, not just the label)
    expect(screen.getByText(/Config-Driven Workflow Builder/i)).toBeInTheDocument();
  });
});
