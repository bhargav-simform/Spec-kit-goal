import { Alert, Typography } from 'antd';
import type { StepComponentProps } from '@workflow/types';

const { Text } = Typography;

export function FallbackStep({ definition }: StepComponentProps) {
  return (
    <Alert
      type="error"
      showIcon
      message="Unregistered Step Type"
      description={
        <span>
          No component is registered for step type{' '}
          <Text code style={{ fontSize: 13 }}>
            &quot;{definition.type}&quot;
          </Text>
          . Register a component via{' '}
          <Text code style={{ fontSize: 13 }}>
            registry.register(&apos;{definition.type}&apos;, YourComponent)
          </Text>{' '}
          to render this step.
        </span>
      }
      style={{ borderRadius: 10 }}
    />
  );
}
