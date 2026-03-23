import { Button, Checkbox, Form, Input, Select, Space, Typography } from 'antd';
import { DeleteOutlined, PlusOutlined } from '@ant-design/icons';
import type { FormNodeMetadata, FormFieldDef } from '@canvas/types';

export interface FormPanelProps {
  readonly metadata: FormNodeMetadata;
  readonly onChange: (updated: FormNodeMetadata) => void;
}

const FIELD_TYPE_OPTIONS = [
  { value: 'text', label: 'Text' },
  { value: 'email', label: 'Email' },
  { value: 'number', label: 'Number' },
  { value: 'select', label: 'Select' },
  { value: 'radio', label: 'Radio' },
];

function emptyField(): FormFieldDef {
  return { name: '', label: '', fieldType: 'text', required: false };
}

export function FormPanel({ metadata, onChange }: FormPanelProps) {
  const { fields } = metadata;

  const updateField = (idx: number, patch: Partial<FormFieldDef>) => {
    const updated = fields.map((f, i) => (i === idx ? { ...f, ...patch } : f));
    onChange({ ...metadata, fields: updated });
  };

  const addField = () => {
    onChange({ ...metadata, fields: [...fields, emptyField()] });
  };

  const removeField = (idx: number) => {
    onChange({ ...metadata, fields: fields.filter((_, i) => i !== idx) });
  };

  return (
    <Form layout="vertical" size="small">
      {fields.length === 0 && (
        <Typography.Text type="secondary" style={{ fontSize: 12 }}>
          No fields — click "Add Field" to start.
        </Typography.Text>
      )}
      {fields.map((field, idx) => (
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
            onClick={() => removeField(idx)}
            style={{ position: 'absolute', top: 4, right: 4, padding: 0, height: 20 }}
            aria-label={`Remove field ${idx + 1}`}
          />
          <Form.Item label="Name" style={{ marginBottom: 6 }}>
            <Input
              size="small"
              value={field.name}
              onChange={(e) => updateField(idx, { name: e.target.value })}
              placeholder="field_name"
              aria-label={`Field ${idx + 1} name`}
            />
          </Form.Item>
          <Form.Item label="Label" style={{ marginBottom: 6 }}>
            <Input
              size="small"
              value={field.label}
              onChange={(e) => updateField(idx, { label: e.target.value })}
              placeholder="Display label"
              aria-label={`Field ${idx + 1} label`}
            />
          </Form.Item>
          <Form.Item label="Type" style={{ marginBottom: 6 }}>
            <Select
              size="small"
              value={field.fieldType}
              options={FIELD_TYPE_OPTIONS}
              onChange={(val) => updateField(idx, { fieldType: val })}
              style={{ width: '100%' }}
              aria-label={`Field ${idx + 1} type`}
            />
          </Form.Item>
          <Checkbox
            checked={field.required ?? false}
            onChange={(e) => updateField(idx, { required: e.target.checked })}
            aria-label={`Field ${idx + 1} required`}
          >
            Required
          </Checkbox>
        </div>
      ))}
      <Space>
        <Button size="small" icon={<PlusOutlined />} onClick={addField} aria-label="Add field">
          Add Field
        </Button>
      </Space>
    </Form>
  );
}

export default FormPanel;
