import { Form, Input, Select, InputNumber, Radio, Checkbox, Typography } from 'antd';
import type { StepComponentProps } from '@workflow/types';

const { Title, Text } = Typography;

export interface FormFieldDefinition {
  name: string;
  label: string;
  fieldType: 'text' | 'email' | 'number' | 'select' | 'textarea' | 'radio' | 'checkbox';
  required?: boolean;
  placeholder?: string;
  options?: Array<{ label: string; value: string | number }>;
  defaultValue?: unknown;
}

interface FormStepMetadata {
  fields: FormFieldDefinition[];
}

export function FormStep({ definition, workflowState, onDataChange }: StepComponentProps) {
  const metadata = (definition.metadata ?? { fields: [] }) as unknown as FormStepMetadata;
  const fields = metadata.fields ?? [];

  // Pre-populate from saved workflow state
  const savedValues = (workflowState[definition.id] ?? {}) as Record<string, unknown>;

  const [form] = Form.useForm();

  function renderField(field: FormFieldDefinition) {
    switch (field.fieldType) {
      case 'email':
        return (
          <Input
            type="email"
            placeholder={field.placeholder}
            size="large"
            style={{ borderRadius: 8 }}
          />
        );
      case 'number':
        return (
          <InputNumber
            placeholder={field.placeholder}
            size="large"
            style={{ width: '100%', borderRadius: 8 }}
          />
        );
      case 'select':
        return (
          <Select
            placeholder={field.placeholder ?? `Select ${field.label.toLowerCase()}`}
            options={field.options}
            size="large"
            style={{ width: '100%' }}
            allowClear
          />
        );
      case 'textarea':
        return (
          <Input.TextArea placeholder={field.placeholder} rows={4} style={{ borderRadius: 8 }} />
        );
      case 'radio':
        return (
          <Radio.Group style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {(field.options ?? []).map((opt) => (
              <Radio key={String(opt.value)} value={opt.value} style={{ fontSize: 14 }}>
                {opt.label}
              </Radio>
            ))}
          </Radio.Group>
        );
      case 'checkbox':
        return (
          <Checkbox.Group
            style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}
            options={(field.options ?? []).map((opt) => ({
              label: opt.label,
              value: opt.value,
            }))}
          />
        );
      case 'text':
      default:
        return <Input placeholder={field.placeholder} size="large" style={{ borderRadius: 8 }} />;
    }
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
      <Form
        form={form}
        layout="vertical"
        initialValues={savedValues}
        onValuesChange={(_changed, allValues) => {
          onDataChange(allValues as Record<string, unknown>);
        }}
        requiredMark="optional"
      >
        {fields.map((field) => (
          <Form.Item
            key={field.name}
            name={field.name}
            label={
              <Text strong style={{ fontSize: 14 }}>
                {field.label}
              </Text>
            }
            rules={[{ required: field.required, message: `${field.label} is required` }]}
            style={{ marginBottom: 24 }}
          >
            {renderField(field)}
          </Form.Item>
        ))}
      </Form>
    </div>
  );
}
