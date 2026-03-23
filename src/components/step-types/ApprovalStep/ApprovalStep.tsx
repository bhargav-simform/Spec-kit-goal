import { Card, Input, Radio, Space, Typography } from 'antd';
import type { StepComponentProps } from '@workflow/types';

const { Title, Text } = Typography;

interface ApprovalStepMetadata {
  question?: string;
  showComment?: boolean;
}

interface ApprovalStepOutput {
  approved?: boolean;
  comment?: string;
}

export function ApprovalStep({ definition, workflowState, onDataChange }: StepComponentProps) {
  const metadata = (definition.metadata ?? {}) as ApprovalStepMetadata;
  const savedData = (workflowState[definition.id] ?? {}) as ApprovalStepOutput;

  function handleApprovalChange(approved: boolean) {
    onDataChange({ ...savedData, approved });
  }

  function handleCommentChange(comment: string) {
    onDataChange({ ...savedData, comment });
  }

  return (
    <div>
      <div style={{ marginBottom: 28 }}>
        <Title level={3} style={{ marginBottom: 6, color: '#1e293b' }}>
          {definition.label}
        </Title>
        {definition.description && (
          <Text type="secondary" style={{ fontSize: 15 }}>
            {definition.description}
          </Text>
        )}
      </div>

      {metadata.question && (
        <Card
          style={{
            background: '#f8faff',
            border: '1px solid #bae0ff',
            borderRadius: 10,
            marginBottom: 24,
          }}
          styles={{ body: { padding: '16px 20px' } }}
        >
          <Text style={{ fontSize: 15, fontWeight: 500, color: '#1e293b' }}>
            {metadata.question}
          </Text>
        </Card>
      )}

      <Radio.Group
        value={savedData.approved}
        onChange={(e) => handleApprovalChange(e.target.value as boolean)}
        style={{ width: '100%', marginBottom: 20 }}
      >
        <Space direction="vertical" style={{ width: '100%', gap: 12 }}>
          <Radio
            value={true}
            style={{
              padding: '12px 16px',
              border: savedData.approved === true ? '2px solid #52c41a' : '1px solid #e6efff',
              borderRadius: 8,
              width: '100%',
              background: savedData.approved === true ? '#f6ffed' : '#fff',
            }}
          >
            <Text strong style={{ color: '#52c41a' }}>
              Approve
            </Text>
          </Radio>
          <Radio
            value={false}
            style={{
              padding: '12px 16px',
              border: savedData.approved === false ? '2px solid #ff4d4f' : '1px solid #e6efff',
              borderRadius: 8,
              width: '100%',
              background: savedData.approved === false ? '#fff2f0' : '#fff',
            }}
          >
            <Text strong style={{ color: '#ff4d4f' }}>
              Reject
            </Text>
          </Radio>
        </Space>
      </Radio.Group>

      {metadata.showComment && (
        <div>
          <Text strong style={{ display: 'block', marginBottom: 8 }}>
            Comments
          </Text>
          <Input.TextArea
            rows={3}
            placeholder="Add a comment (optional)"
            value={savedData.comment ?? ''}
            onChange={(e) => handleCommentChange(e.target.value)}
            style={{ borderRadius: 8 }}
          />
        </div>
      )}
    </div>
  );
}
