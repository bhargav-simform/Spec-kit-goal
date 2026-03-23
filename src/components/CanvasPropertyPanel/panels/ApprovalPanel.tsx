import { Form, Input } from 'antd';
import type { ApprovalNodeMetadata } from '@canvas/types';

export interface ApprovalPanelProps {
  readonly metadata: ApprovalNodeMetadata;
  readonly onChange: (updated: ApprovalNodeMetadata) => void;
}

export function ApprovalPanel({ metadata, onChange }: ApprovalPanelProps) {
  return (
    <Form layout="vertical" size="small">
      <Form.Item label="Approval Question" style={{ marginBottom: 0 }}>
        <Input
          value={metadata.question}
          onChange={(e) => onChange({ ...metadata, question: e.target.value })}
          placeholder="Enter the approval question…"
          aria-label="Approval question"
        />
      </Form.Item>
    </Form>
  );
}

export default ApprovalPanel;
