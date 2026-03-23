import { useEffect } from 'react';
import { Typography, Result, Card } from 'antd';
import type { StepComponentProps } from '@workflow/types';

const { Title, Paragraph, Text } = Typography;

// Metadata shapes for info steps
interface InfoStepMetadata {
  content?: string;
  resultStatus?: 'success' | 'error' | 'info' | 'warning' | '404' | '403' | '500';
}

export function InfoStep({ definition, onDataChange }: StepComponentProps) {
  const metadata = (definition.metadata ?? {}) as InfoStepMetadata;

  // Info steps produce no data — report empty on mount
  useEffect(() => {
    onDataChange({});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [definition.id]);

  if (metadata.resultStatus) {
    return (
      <Result
        status={metadata.resultStatus}
        title={definition.label}
        subTitle={definition.description}
        extra={metadata.content ? <Paragraph>{metadata.content}</Paragraph> : undefined}
      />
    );
  }

  return (
    <div style={{ maxWidth: 560 }}>
      <div style={{ marginBottom: 24 }}>
        <Title level={3} style={{ marginBottom: 6, color: '#1677ff' }}>
          {definition.label}
        </Title>
        {definition.description && (
          <Text type="secondary" style={{ fontSize: 15 }}>
            {definition.description}
          </Text>
        )}
      </div>
      {metadata.content && (
        <Card
          style={{
            background: 'linear-gradient(135deg, #f0f7ff, #e8f4ff)',
            border: '1px solid #bae0ff',
            borderRadius: 12,
          }}
          styles={{ body: { padding: '20px 24px' } }}
        >
          <Paragraph style={{ margin: 0, fontSize: 15, lineHeight: 1.7, color: '#334155' }}>
            {metadata.content}
          </Paragraph>
        </Card>
      )}
    </div>
  );
}
