import { memo } from 'react';
import { Steps } from 'antd';
import { useWorkflow } from '@workflow/context/useWorkflow';

export const WorkflowStepper = memo(function WorkflowStepper() {
  const { schema, history, currentStepId } = useWorkflow();

  const historySet = new Set(history);

  const items = schema.steps.map((step) => {
    let status: 'finish' | 'process' | 'wait' = 'wait';
    if (historySet.has(step.id)) {
      status = 'finish';
    } else if (step.id === currentStepId) {
      status = 'process';
    }
    return {
      key: step.id,
      title: step.label,
      description: step.description,
      status,
    };
  });

  return (
    <nav aria-label="Workflow progress">
      <Steps items={items} direction="horizontal" size="default" style={{ fontSize: 13 }} />
    </nav>
  );
});
