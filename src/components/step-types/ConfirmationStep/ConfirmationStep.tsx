import { Button, Card, Descriptions, Space, Tag, Typography } from 'antd';
import { useWorkflow } from '@workflow/context/useWorkflow';
import type { StepComponentProps } from '@workflow/types';

const { Title, Text, Paragraph } = Typography;

interface ConfirmationSectionDefinition {
  title: string;
  fields: Array<{
    label: string;
    stepId: string;
    fieldKey: string;
  }>;
}

interface ConfirmationStepMetadata {
  sections: ConfirmationSectionDefinition[];
  confirmLabel?: string;
}

export function ConfirmationStep({ definition }: StepComponentProps) {
  const { workflowState, advance, goBack, canGoBack } = useWorkflow();
  const metadata = (definition.metadata ?? {
    sections: [],
  }) as unknown as ConfirmationStepMetadata;
  const sections = metadata.sections ?? [];

  return (
    <div>
      {/* Header */}
      <div style={{ marginBottom: 28 }}>
        <Title level={3} style={{ marginBottom: 6, color: '#1e293b' }}>
          {definition.label}
        </Title>
        {definition.description && (
          <Paragraph type="secondary" style={{ fontSize: 15, marginBottom: 0 }}>
            {definition.description}
          </Paragraph>
        )}
      </div>

      {/* Review sections */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16, marginBottom: 32 }}>
        {sections.map((section) => (
          <Card
            key={section.title}
            size="small"
            title={
              <Text strong style={{ fontSize: 14, color: '#1677ff' }}>
                {section.title}
              </Text>
            }
            style={{
              border: '1px solid #e6efff',
              borderRadius: 10,
            }}
            styles={{ header: { background: '#f5f8ff', borderBottom: '1px solid #e6efff' } }}
          >
            <Descriptions
              column={1}
              size="small"
              styles={{
                label: { color: '#64748b', fontWeight: 500, width: 160 },
                content: { color: '#1e293b' },
              }}
            >
              {section.fields.map((field) => {
                const stepData = workflowState[field.stepId];
                const raw =
                  stepData && field.fieldKey in (stepData as Record<string, unknown>)
                    ? (stepData as Record<string, unknown>)[field.fieldKey]
                    : undefined;
                const value =
                  raw !== undefined && raw !== null && raw !== ''
                    ? String(Array.isArray(raw) ? raw.join(', ') : raw)
                    : undefined;
                return (
                  <Descriptions.Item key={field.fieldKey} label={field.label}>
                    {value ? (
                      <Tag color="blue" style={{ borderRadius: 6, fontWeight: 500 }}>
                        {value}
                      </Tag>
                    ) : (
                      <Text type="secondary">{'\u2014'}</Text>
                    )}
                  </Descriptions.Item>
                );
              })}
            </Descriptions>
          </Card>
        ))}
      </div>

      {/* Action buttons */}
      <Space style={{ width: '100%', justifyContent: canGoBack ? 'space-between' : 'flex-end' }}>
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
        <Button
          type="primary"
          size="large"
          onClick={advance}
          aria-label="Confirm and complete workflow"
          style={{
            minWidth: 180,
            height: 44,
            borderRadius: 10,
            fontSize: 15,
            fontWeight: 600,
          }}
        >
          {metadata.confirmLabel ?? 'Confirm'}
        </Button>
      </Space>
    </div>
  );
}
