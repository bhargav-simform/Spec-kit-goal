import { Form } from 'antd';
import TextArea from 'antd/es/input/TextArea';
import type { InfoNodeMetadata } from '@canvas/types';

export interface InfoPanelProps {
  readonly metadata: InfoNodeMetadata;
  readonly onChange: (updated: InfoNodeMetadata) => void;
}

export function InfoPanel({ metadata, onChange }: InfoPanelProps) {
  return (
    <Form layout="vertical" size="small">
      <Form.Item label="Content" style={{ marginBottom: 0 }}>
        <TextArea
          value={metadata.content}
          onChange={(e) => onChange({ ...metadata, content: e.target.value })}
          rows={4}
          placeholder="Enter info content…"
          aria-label="Info content"
        />
      </Form.Item>
    </Form>
  );
}

export default InfoPanel;
