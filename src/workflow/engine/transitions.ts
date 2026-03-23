import type { WorkflowSchema, WorkflowState, StepDataMap } from '../types';

/**
 * Evaluates the transition rules for the current step and returns the target step ID.
 *
 * Evaluation semantics:
 * 1. Iterate transitions in declaration order.
 * 2. Call rule.condition(state) if present; skip rule on false or exception.
 * 3. Return the first rule whose condition passes, or the first unconditional rule.
 * 4. Return null if no rule matches.
 */
export function resolveNextStep(
  schema: WorkflowSchema,
  currentStepId: string,
  stepData: StepDataMap,
): string | null {
  const currentStep = schema.steps.find((s) => s.id === currentStepId);
  if (!currentStep || currentStep.transitions.length === 0) {
    return null;
  }

  // Build a read-only WorkflowState view for condition predicates
  const state: WorkflowState = stepData as WorkflowState;

  for (const rule of currentStep.transitions) {
    if (!rule.condition) {
      // Unconditional rule — always matches
      return rule.target;
    }
    try {
      if (rule.condition(state)) {
        return rule.target;
      }
    } catch {
      // Treat condition exceptions as false — skip this rule
    }
  }

  return null;
}
