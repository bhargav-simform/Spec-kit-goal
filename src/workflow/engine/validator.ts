import { WorkflowSchemaError } from '../errors';
import type { WorkflowSchema, TransitionRule } from '../types';

/**
 * Validates a WorkflowSchema synchronously. Throws WorkflowSchemaError on first violation.
 *
 * Rules enforced:
 * 1. id must be a non-empty string
 * 2. steps must be a non-empty array
 * 3. No duplicate step IDs
 * 4. initialStep must reference a valid step.id
 * 5. All TransitionRule.target values must reference valid step IDs
 * 6. At least one terminal step (step.terminal === true OR step.transitions.length === 0)
 * 7. No circular transitions (DFS white-grey-black cycle detection)
 */
export function validateSchema(schema: WorkflowSchema): void {
  // Rule 1: non-empty id
  if (!schema.id || typeof schema.id !== 'string' || schema.id.trim() === '') {
    throw new WorkflowSchemaError('MISSING_FIELD', 'schema.id must be a non-empty string');
  }

  // Rule 2: non-empty steps array
  if (!Array.isArray(schema.steps) || schema.steps.length === 0) {
    throw new WorkflowSchemaError(
      'MISSING_FIELD',
      'schema.steps must be a non-empty array of StepDefinition',
    );
  }

  // Build step ID set while checking for duplicates (Rule 3)
  const stepIds = new Set<string>();
  for (const step of schema.steps) {
    if (stepIds.has(step.id)) {
      throw new WorkflowSchemaError(
        'DUPLICATE_STEP_ID',
        `Duplicate step id "${step.id}" found in schema "${schema.id}"`,
      );
    }
    stepIds.add(step.id);
  }

  // Rule 4: initialStep references a valid step
  if (!stepIds.has(schema.initialStep)) {
    throw new WorkflowSchemaError(
      'MISSING_FIELD',
      `schema.initialStep "${schema.initialStep}" does not reference any step id in schema "${schema.id}"`,
    );
  }

  // Rule 5: all transition targets reference valid steps
  for (const step of schema.steps) {
    for (const rule of step.transitions) {
      if (!stepIds.has(rule.target)) {
        throw new WorkflowSchemaError(
          'INVALID_TARGET',
          `Step "${step.id}" has a transition targeting "${rule.target}" which is not a valid step id in schema "${schema.id}"`,
        );
      }
    }
  }

  // Rule 6: at least one terminal step (check AFTER cycle detection to give better errors)
  // NOTE: This check is done after DFS so circular schemas get CIRCULAR_TRANSITION first.

  // Rule 7 (checked first): DFS cycle detection (white = 0, grey = 1, black = 2)
  const color = new Map<string, 0 | 1 | 2>();
  for (const step of schema.steps) {
    color.set(step.id, 0);
  }

  // Build adjacency map
  const adjacency = new Map<string, readonly string[]>();
  for (const step of schema.steps) {
    adjacency.set(
      step.id,
      step.transitions.map((r: TransitionRule) => r.target),
    );
  }

  function dfs(nodeId: string): void {
    color.set(nodeId, 1); // grey — in current DFS path
    const neighbours = adjacency.get(nodeId) ?? [];
    for (const neighbour of neighbours) {
      const neighbourColor = color.get(neighbour);
      if (neighbourColor === 1) {
        // Back edge — cycle detected
        throw new WorkflowSchemaError(
          'CIRCULAR_TRANSITION',
          `Circular transition detected in schema "${schema.id}": step "${nodeId}" transitions to "${neighbour}" which is already in the current path`,
        );
      }
      if (neighbourColor === 0) {
        dfs(neighbour);
      }
      // neighbourColor === 2 means already fully processed — no cycle through this node
    }
    color.set(nodeId, 2); // black — fully processed
  }

  for (const step of schema.steps) {
    if (color.get(step.id) === 0) {
      dfs(step.id);
    }
  }

  // Rule 6: at least one terminal step (checked after cycle detection)
  const hasTerminal = schema.steps.some(
    (step) => step.terminal === true || step.transitions.length === 0,
  );
  if (!hasTerminal) {
    throw new WorkflowSchemaError(
      'MISSING_TERMINAL_STEP',
      `Schema "${schema.id}" has no terminal step. At least one step must have terminal:true or an empty transitions array.`,
    );
  }
}
