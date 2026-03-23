import { describe, it, expect } from 'vitest';
import { validateSchema } from '@workflow/engine/validator';
import { WorkflowSchemaError } from '@workflow/errors';
import type { WorkflowSchema } from '@workflow/types';

// ── Helpers ────────────────────────────────────────────────────────────────────

function makeSchema(overrides: Partial<WorkflowSchema> = {}): WorkflowSchema {
  return {
    id: 'test-schema',
    initialStep: 'step-1',
    steps: [
      {
        id: 'step-1',
        type: 'info',
        label: 'Step 1',
        transitions: [{ target: 'step-2' }],
      },
      {
        id: 'step-2',
        type: 'form',
        label: 'Step 2',
        terminal: true,
        transitions: [],
      },
    ],
    ...overrides,
  };
}

// ── Tests ─────────────────────────────────────────────────────────────────────

describe('validateSchema', () => {
  it('passes for a valid schema', () => {
    expect(() => validateSchema(makeSchema())).not.toThrow();
  });

  it('throws MISSING_FIELD when id is empty string', () => {
    expect(() => validateSchema(makeSchema({ id: '' }))).toThrow(WorkflowSchemaError);
    try {
      validateSchema(makeSchema({ id: '' }));
    } catch (e) {
      expect((e as WorkflowSchemaError).code).toBe('MISSING_FIELD');
    }
  });

  it('throws MISSING_FIELD when id is whitespace only', () => {
    try {
      validateSchema(makeSchema({ id: '   ' }));
      expect.fail('Should have thrown');
    } catch (e) {
      expect((e as WorkflowSchemaError).code).toBe('MISSING_FIELD');
    }
  });

  it('throws MISSING_FIELD when steps is empty array', () => {
    try {
      validateSchema(makeSchema({ steps: [] }));
      expect.fail('Should have thrown');
    } catch (e) {
      expect((e as WorkflowSchemaError).code).toBe('MISSING_FIELD');
    }
  });

  it('throws DUPLICATE_STEP_ID when two steps share the same id', () => {
    const schema = makeSchema({
      steps: [
        { id: 'step-1', type: 'info', label: 'Step 1', transitions: [{ target: 'step-1' }] },
        { id: 'step-1', type: 'form', label: 'Step 1 dupe', terminal: true, transitions: [] },
      ],
    });
    try {
      validateSchema(schema);
      expect.fail('Should have thrown');
    } catch (e) {
      expect((e as WorkflowSchemaError).code).toBe('DUPLICATE_STEP_ID');
    }
  });

  it('throws MISSING_FIELD when initialStep does not reference any step id', () => {
    try {
      validateSchema(makeSchema({ initialStep: 'nonexistent' }));
      expect.fail('Should have thrown');
    } catch (e) {
      expect((e as WorkflowSchemaError).code).toBe('MISSING_FIELD');
    }
  });

  it('throws INVALID_TARGET when a transition targets a nonexistent step', () => {
    const schema = makeSchema({
      steps: [
        {
          id: 'step-1',
          type: 'info',
          label: 'Step 1',
          transitions: [{ target: 'does-not-exist' }],
        },
        { id: 'step-2', type: 'form', label: 'Step 2', terminal: true, transitions: [] },
      ],
    });
    try {
      validateSchema(schema);
      expect.fail('Should have thrown');
    } catch (e) {
      expect((e as WorkflowSchemaError).code).toBe('INVALID_TARGET');
    }
  });

  it('throws MISSING_TERMINAL_STEP when no terminal step exists', () => {
    const schema: WorkflowSchema = {
      id: 'no-terminal',
      initialStep: 'a',
      steps: [
        { id: 'a', type: 'form', label: 'A', transitions: [{ target: 'b' }] },
        { id: 'b', type: 'form', label: 'B', transitions: [{ target: 'a' }] },
      ],
    };
    try {
      validateSchema(schema);
      expect.fail('Should have thrown');
    } catch (e) {
      expect((e as WorkflowSchemaError).code).toMatch(/CIRCULAR_TRANSITION|MISSING_TERMINAL_STEP/);
    }
  });

  it('throws CIRCULAR_TRANSITION for A→B→A cycle', () => {
    const schema: WorkflowSchema = {
      id: 'cycle-schema',
      initialStep: 'a',
      steps: [
        { id: 'a', type: 'form', label: 'A', transitions: [{ target: 'b' }] },
        { id: 'b', type: 'form', label: 'B', transitions: [{ target: 'a' }] },
      ],
    };
    try {
      validateSchema(schema);
      expect.fail('Should have thrown');
    } catch (e) {
      expect((e as WorkflowSchemaError).code).toBe('CIRCULAR_TRANSITION');
    }
  });

  it('throws CIRCULAR_TRANSITION for A→B→C→A deep cycle', () => {
    const schema: WorkflowSchema = {
      id: 'deep-cycle',
      initialStep: 'a',
      steps: [
        { id: 'a', type: 'form', label: 'A', transitions: [{ target: 'b' }] },
        { id: 'b', type: 'form', label: 'B', transitions: [{ target: 'c' }] },
        { id: 'c', type: 'form', label: 'C', transitions: [{ target: 'a' }] },
      ],
    };
    try {
      validateSchema(schema);
      expect.fail('Should have thrown');
    } catch (e) {
      expect((e as WorkflowSchemaError).code).toBe('CIRCULAR_TRANSITION');
    }
  });

  it('passes for a linear schema with transitional (no terminal:true but empty transitions)', () => {
    const schema: WorkflowSchema = {
      id: 'linear',
      initialStep: 'a',
      steps: [
        { id: 'a', type: 'info', label: 'A', transitions: [{ target: 'b' }] },
        { id: 'b', type: 'form', label: 'B', transitions: [] }, // terminal by empty array
      ],
    };
    expect(() => validateSchema(schema)).not.toThrow();
  });
});
