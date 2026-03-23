import { memo } from 'react';
import { Button, Space } from 'antd';
import { useWorkflow } from '@workflow/context/useWorkflow';

export const WorkflowNav = memo(function WorkflowNav() {
  const { canAdvance, canGoBack, advance, goBack, currentStep, isCompleted } = useWorkflow();

  // Hide nav once workflow is completed
  if (isCompleted) return null;

  // ConfirmationStep has its own CTA button — hide nav to avoid duplicate actions
  if (currentStep.type === 'confirmation') return null;

  const isTerminal = currentStep.terminal === true || currentStep.transitions.length === 0;
  const nextLabel = isTerminal ? 'Finish' : 'Next';

  return (
    <div
      style={{
        display: 'flex',
        justifyContent: canGoBack ? 'space-between' : 'flex-end',
        alignItems: 'center',
      }}
    >
      {canGoBack && (
        <Button
          type="default"
          size="large"
          onClick={goBack}
          aria-label="Go to previous step"
          style={{ minWidth: 100 }}
        >
          Back
        </Button>
      )}
      <Space>
        <Button
          type="primary"
          size="large"
          onClick={advance}
          disabled={!canAdvance && !isTerminal}
          aria-label={isTerminal ? 'Finish workflow' : 'Go to next step'}
          style={{ minWidth: 120 }}
        >
          {nextLabel}
        </Button>
      </Space>
    </div>
  );
});
