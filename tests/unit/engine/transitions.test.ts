import { describe, it, expect, vi } from 'vitest';
import { resolveNextStep } from '@workflow/engine/transitions';
import type { WorkflowSchema } from '@workflow/types';

const branchingSchema: WorkflowSchema = {
  id: 'branching',
  initialStep: 'start',
  steps: [
    {
      id: 'start',
      type: 'form',
      label: 'Start',
      transitions: [
        { target: 'admin-path', condition: (state) => state['start']?.['role'] === 'admin' },
        { target: 'user-path', condition: (state) => state['start']?.['role'] === 'user' },
      ],
    },
    {
      id: 'admin-path',
      type: 'form',
      label: 'Admin Path',
      transitions: [{ target: 'end' }],
    },
    {
      id: 'user-path',
      type: 'form',
      label: 'User Path',
      transitions: [{ target: 'end' }],
    },
    {
      id: 'end',
      type: 'info',
      label: 'End',
      terminal: true,
      transitions: [],
    },
  ],
};

describe('resolveNextStep', () => {
  it('returns the first matching condition target', () => {
    const result = resolveNextStep(branchingSchema, 'start', { start: { role: 'admin' } });
    expect(result).toBe('admin-path');
  });

  it('returns the second matching condition target when first does not match', () => {
    const result = resolveNextStep(branchingSchema, 'start', { start: { role: 'user' } });
    expect(result).toBe('user-path');
  });

  it('returns null when no conditions match', () => {
    const result = resolveNextStep(branchingSchema, 'start', { start: { role: 'unknown' } });
    expect(result).toBeNull();
  });

  it('returns target of unconditional rule when no condition is present', () => {
    const result = resolveNextStep(branchingSchema, 'admin-path', {});
    expect(result).toBe('end');
  });

  it('treats condition exceptions as false and skips that rule', () => {
    const schema: WorkflowSchema = {
      id: 'throw-test',
      initialStep: 'a',
      steps: [
        {
          id: 'a',
          type: 'form',
          label: 'A',
          transitions: [
            {
              target: 'b',
              condition: () => {
                throw new Error('condition error');
              },
            },
            { target: 'c' }, // unconditional fallback
          ],
        },
        { id: 'b', type: 'form', label: 'B', terminal: true, transitions: [] },
        { id: 'c', type: 'form', label: 'C', terminal: true, transitions: [] },
      ],
    };
    const result = resolveNextStep(schema, 'a', {});
    expect(result).toBe('c');
  });

  it('returns null when transitions array is empty', () => {
    const result = resolveNextStep(branchingSchema, 'end', {});
    expect(result).toBeNull();
  });

  it('returns null when step is not found', () => {
    const result = resolveNextStep(branchingSchema, 'nonexistent', {});
    expect(result).toBeNull();
  });

  it('uses unconditional rule as fallback after all conditions fail', () => {
    const schema: WorkflowSchema = {
      id: 'fallback-test',
      initialStep: 'a',
      steps: [
        {
          id: 'a',
          type: 'form',
          label: 'A',
          transitions: [
            { target: 'b', condition: () => false },
            { target: 'c', condition: () => false },
            { target: 'd' }, // unconditional fallback
          ],
        },
        { id: 'b', type: 'form', label: 'B', terminal: true, transitions: [] },
        { id: 'c', type: 'form', label: 'C', terminal: true, transitions: [] },
        { id: 'd', type: 'form', label: 'D', terminal: true, transitions: [] },
      ],
    };
    const result = resolveNextStep(schema, 'a', {});
    expect(result).toBe('d');
  });

  it('uses the spy to confirm condition is called with state', () => {
    const conditionSpy = vi.fn().mockReturnValue(true);
    const schema: WorkflowSchema = {
      id: 'spy-test',
      initialStep: 'a',
      steps: [
        {
          id: 'a',
          type: 'form',
          label: 'A',
          transitions: [{ target: 'b', condition: conditionSpy }],
        },
        { id: 'b', type: 'form', label: 'B', terminal: true, transitions: [] },
      ],
    };
    const stepData = { a: { key: 'value' } };
    resolveNextStep(schema, 'a', stepData);
    expect(conditionSpy).toHaveBeenCalledWith(stepData);
  });
});
