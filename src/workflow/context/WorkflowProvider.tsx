import { useMachine } from '@xstate/react';
import { useEffect, useMemo, useRef, type ReactNode } from 'react';
import { message } from 'antd';
import { validateSchema } from '../engine/validator';
import { buildWorkflowMachine } from '../engine/machine';
import { resolveNextStep } from '../engine/transitions';
import { WorkflowReactContext } from './WorkflowContext';
import type {
  IComponentRegistry,
  PersistedWorkflowState,
  WorkflowContextValue,
  WorkflowSchema,
} from '../types';

const STORAGE_PREFIX = 'workflow:';

function loadPersistedState(
  persistenceKey: string | undefined,
  schemaId: string,
): PersistedWorkflowState | null {
  if (!persistenceKey) return null;
  try {
    const raw = localStorage.getItem(`${STORAGE_PREFIX}${persistenceKey}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PersistedWorkflowState;
    // Only restore if it belongs to the same schema
    if (parsed.schemaId !== schemaId) return null;
    return parsed;
  } catch {
    return null;
  }
}

interface WorkflowProviderProps {
  schema: WorkflowSchema;
  registry: IComponentRegistry;
  persistenceKey?: string;
  onComplete?: (finalState: Record<string, unknown>) => void;
  children: ReactNode;
}

export function WorkflowProvider({
  schema,
  registry,
  persistenceKey,
  onComplete,
  children,
}: WorkflowProviderProps) {
  // Validate synchronously before any rendering — throws WorkflowSchemaError if invalid
  useMemo(() => {
    validateSchema(schema);
  }, [schema]);

  const machine = useMemo(() => buildWorkflowMachine(schema), [schema]);

  // Load previously persisted state once (on mount only)
  const restoredRef = useRef<PersistedWorkflowState | null>(
    loadPersistedState(persistenceKey, schema.id),
  );

  const [snapshot, send] = useMachine(machine, {
    input: {
      schema,
      ...(restoredRef.current
        ? {
            currentStepId: restoredRef.current.currentStepId,
            stepData: restoredRef.current.stepData,
            history: restoredRef.current.history,
          }
        : undefined),
    },
  });

  const { currentStepId, stepData, history } = snapshot.context;

  // Fire onComplete when the machine reaches the 'complete' final state
  useEffect(() => {
    if (snapshot.status === 'done') {
      if (onComplete) {
        onComplete(stepData as Record<string, unknown>);
      } else {
        console.warn(
          '[WorkflowProvider] Terminal step reached but no onComplete prop was provided.',
        );
      }
    }
  }, [snapshot.status, stepData, onComplete]);

  // Persist workflow state to localStorage whenever it changes
  useEffect(() => {
    if (!persistenceKey) return;
    // Don't persist completed workflows
    if (snapshot.status === 'done') {
      localStorage.removeItem(`${STORAGE_PREFIX}${persistenceKey}`);
      return;
    }
    const persisted: PersistedWorkflowState = {
      schemaId: schema.id,
      currentStepId,
      stepData,
      history,
      savedAt: new Date().toISOString(),
    };
    localStorage.setItem(`${STORAGE_PREFIX}${persistenceKey}`, JSON.stringify(persisted));
  }, [persistenceKey, schema.id, currentStepId, stepData, history, snapshot.status]);

  const canAdvance = resolveNextStep(schema, currentStepId, stepData) !== null;
  const canGoBack = history.length > 0;

  const currentStep = schema.steps.find((s) => s.id === currentStepId);
  if (!currentStep) {
    throw new Error(
      `[WorkflowProvider] currentStepId "${currentStepId}" not found in schema "${schema.id}"`,
    );
  }

  const contextValue: WorkflowContextValue = {
    schema,
    registry,
    currentStepId,
    currentStep,
    workflowState: stepData,
    history,
    canAdvance,
    canGoBack,
    isCompleted: snapshot.status === 'done',
    updateStepData: (data) => {
      send({ type: 'UPDATE_STEP_DATA', data });
    },
    advance: () => {
      // Check if this is a terminal step — fire COMPLETE instead of NEXT
      if (currentStep.terminal === true || currentStep.transitions.length === 0) {
        send({ type: 'COMPLETE' });
        return;
      }
      // Check if there's a valid transition — show error if none matches
      const nextStep = resolveNextStep(schema, currentStepId, stepData);
      if (nextStep === null) {
        void message.error('No next step found — please review your answers and try again.');
        return;
      }
      send({ type: 'NEXT' });
    },
    goBack: () => {
      send({ type: 'BACK' });
    },
  };

  return (
    <WorkflowReactContext.Provider value={contextValue}>{children}</WorkflowReactContext.Provider>
  );
}
