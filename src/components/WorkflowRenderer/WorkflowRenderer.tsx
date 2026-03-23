import { memo } from 'react';
import { Button, Result } from 'antd';
import { useWorkflow } from '@workflow/context/useWorkflow';
import { FallbackStep } from '@components/FallbackStep';

export const WorkflowRenderer = memo(function WorkflowRenderer() {
  const { currentStep, registry, workflowState, updateStepData, isCompleted } = useWorkflow();

  if (isCompleted) {
    return (
      <Result
        status="success"
        title="All done!"
        subTitle="Your workflow has been completed successfully. You can close this window or restart."
        extra={
          <Button
            type="primary"
            size="large"
            onClick={() => {
              localStorage.clear();
              window.location.reload();
            }}
          >
            Start Over
          </Button>
        }
      />
    );
  }

  const StepComponent = registry.get(currentStep.type);

  if (!StepComponent) {
    return (
      <FallbackStep
        definition={currentStep}
        workflowState={workflowState}
        onDataChange={updateStepData}
      />
    );
  }

  return (
    <StepComponent
      definition={currentStep}
      workflowState={workflowState}
      onDataChange={updateStepData}
    />
  );
});
