export type WorkflowSchemaErrorCode =
  | 'MISSING_FIELD'
  | 'DUPLICATE_STEP_ID'
  | 'INVALID_TARGET'
  | 'MISSING_TERMINAL_STEP'
  | 'CIRCULAR_TRANSITION';

/** Thrown synchronously by validateSchema() during WorkflowProvider initialisation. */
export class WorkflowSchemaError extends Error {
  readonly code: WorkflowSchemaErrorCode;
  readonly detail: string;

  constructor(code: WorkflowSchemaErrorCode, detail: string) {
    super(`[WorkflowSchemaError:${code}] ${detail}`);
    this.name = 'WorkflowSchemaError';
    this.code = code;
    this.detail = detail;
  }
}

/** Thrown at runtime when no TransitionRule matches during a NEXT transition. */
export class WorkflowRuntimeError extends Error {
  readonly stepId: string;
  readonly workflowId: string;

  constructor(stepId: string, workflowId: string) {
    super(
      `[WorkflowRuntimeError] No matching transition from step "${stepId}" in workflow "${workflowId}"`,
    );
    this.name = 'WorkflowRuntimeError';
    this.stepId = stepId;
    this.workflowId = workflowId;
  }
}
