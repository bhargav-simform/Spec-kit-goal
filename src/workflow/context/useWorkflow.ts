import { useContext } from 'react';
import { WorkflowReactContext } from './WorkflowContext';
import type { WorkflowContextValue } from '../types';

/**
 * Primary hook for consuming workflow state and actions.
 * Must be called inside a WorkflowProvider.
 */
export function useWorkflow(): WorkflowContextValue {
  const ctx = useContext(WorkflowReactContext);
  if (ctx === null) {
    throw new Error(
      'useWorkflow() must be called inside a <WorkflowProvider>. ' +
        'Make sure your component is wrapped with WorkflowProvider.',
    );
  }
  return ctx;
}
