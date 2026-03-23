import { Button, Form, Input, Space, Typography } from 'antd';
import { DeleteOutlined, PlusOutlined } from '@ant-design/icons';
import type { ConfirmationNodeMetadata, ConfirmationSectionDef } from '@canvas/types';

export interface ConfirmationPanelProps {
  readonly metadata: ConfirmationNodeMetadata;
  readonly onChange: (updated: ConfirmationNodeMetadata) => void;
}

function emptySection(): ConfirmationSectionDef {
  return { title: '', fields: [] };
}

export function ConfirmationPanel({ metadata, onChange }: ConfirmationPanelProps) {
  const { sections } = metadata;

  const updateSection = (idx: number, patch: Partial<ConfirmationSectionDef>) => {
    const updated = sections.map((s, i) => (i === idx ? { ...s, ...patch } : s));
    onChange({ ...metadata, sections: updated });
  };

  const addSection = () => {
    onChange({ ...metadata, sections: [...sections, emptySection()] });
  };

  const removeSection = (idx: number) => {
    onChange({ ...metadata, sections: sections.filter((_, i) => i !== idx) });
  };

  return (
    <Form layout="vertical" size="small">
      {sections.length === 0 && (
        <Typography.Text type="secondary" style={{ fontSize: 12 }}>
          No sections — click "Add Section" to start.
        </Typography.Text>
      )}
      {sections.map((section, idx) => (
        <div
          key={idx}
          style={{
            padding: '8px',
            border: '1px solid #e6efff',
            borderRadius: 6,
            marginBottom: 8,
            position: 'relative',
          }}
        >
          <Button
            type="text"
            danger
            size="small"
            icon={<DeleteOutlined />}
            onClick={() => removeSection(idx)}
            style={{ position: 'absolute', top: 4, right: 4, padding: 0, height: 20 }}
            aria-label={`Remove section ${idx + 1}`}
          />
          <Form.Item label="Section Title" style={{ marginBottom: 6 }}>
            <Input
              size="small"
              value={section.title}
              onChange={(e) => updateSection(idx, { title: e.target.value })}
              placeholder="Section title"
              aria-label={`Section ${idx + 1} title`}
            />
          </Form.Item>
        </div>
      ))}
      <Space>
        <Button size="small" icon={<PlusOutlined />} onClick={addSection} aria-label="Add section">
          Add Section
        </Button>
      </Space>
    </Form>
  );
}

export default ConfirmationPanel;
