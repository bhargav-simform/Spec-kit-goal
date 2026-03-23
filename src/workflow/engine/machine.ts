import { setup, assign } from 'xstate';
import { resolveNextStep } from './transitions';
import type { WorkflowSchema, WorkflowMachineContext, StepDataMap } from '../types';

// ── Event union ────────────────────────────────────────────────────────────────

export type WorkflowEvent =
  | { type: 'NEXT' }
  | { type: 'BACK' }
  | { type: 'UPDATE_STEP_DATA'; data: Record<string, unknown> }
  | { type: 'COMPLETE' };

// ── Forward-state invalidation helper ─────────────────────────────────────────

/**
 * When the user navigates back to a previous step, all data collected for steps
 * that were "ahead" of the navigation point is cleared.
 *
 * @param stepData - Current full step data map
 * @param history  - Current history stack (before removing the last entry)
 * @param newCurrentId - The step we are navigating back to
 */
export function clearForwardState(
  stepData: StepDataMap,
  history: string[],
  newCurrentId: string,
): StepDataMap {
  // Find the position of newCurrentId in the current history
  // Steps in history AFTER newCurrentId, plus the old currentStepId, are cleared
  const newHistoryIndex = history.lastIndexOf(newCurrentId);

  // All steps that should be cleared: everything after (and not including) newCurrentId
  // in the original history, plus the current step
  const stepsToKeep = new Set<string>([
    ...history.slice(0, newHistoryIndex < 0 ? history.length : newHistoryIndex + 1),
    newCurrentId,
  ]);

  const cleaned: StepDataMap = {};
  for (const key of Object.keys(stepData)) {
    if (stepsToKeep.has(key)) {
      cleaned[key] = stepData[key];
    }
  }
  return cleaned;
}

// ── Machine factory ────────────────────────────────────────────────────────────

export function buildWorkflowMachine(_schema?: WorkflowSchema) {
  return setup({
    types: {} as {
      context: WorkflowMachineContext;
      input: {
        schema: WorkflowSchema;
        currentStepId?: string;
        stepData?: StepDataMap;
        history?: string[];
      };
      events: WorkflowEvent;
    },
    guards: {
      canAdvance: ({ context }) =>
        resolveNextStep(context.schema, context.currentStepId, context.stepData) !== null,
      canGoBack: ({ context }) => context.history.length > 0,
    },
    actions: {
      saveAndAdvance: assign(({ context }) => {
        const next = resolveNextStep(context.schema, context.currentStepId, context.stepData);
        if (next === null) return {};
        return {
          currentStepId: next,
          history: [...context.history, context.currentStepId],
        };
      }),
      goBack: assign(({ context }) => {
        const prev = context.history.at(-1);
        if (prev === undefined) return {};
        return {
          currentStepId: prev,
          history: context.history.slice(0, -1),
          stepData: clearForwardState(context.stepData, context.history, prev),
        };
      }),
      updateStepData: assign(({ context, event }) => {
        if (event.type !== 'UPDATE_STEP_DATA') return {};
        return {
          stepData: {
            ...context.stepData,
            [context.currentStepId]: event.data,
          },
        };
      }),
    },
  }).createMachine({
    id: 'workflow',
    context: ({ input }) => ({
      schema: input.schema,
      currentStepId: input.currentStepId ?? input.schema.initialStep,
      stepData: input.stepData ?? {},
      history: input.history ?? [],
    }),
    initial: 'active',
    states: {
      active: {
        on: {
          NEXT: {
            guard: 'canAdvance',
            actions: ['saveAndAdvance'],
          },
          BACK: {
            guard: 'canGoBack',
            actions: ['goBack'],
          },
          UPDATE_STEP_DATA: {
            actions: ['updateStepData'],
          },
          COMPLETE: {
            target: 'complete',
          },
        },
      },
      complete: {
        type: 'final',
      },
    },
  });
}
