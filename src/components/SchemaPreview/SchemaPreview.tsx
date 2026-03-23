import { Alert, Collapse, Typography } from 'antd';

export interface SchemaPreviewProps {
  readonly schema: object | null;
  readonly validationErrors: ReadonlyArray<string>;
  readonly visible: boolean;
  readonly onToggle: () => void;
}

export function SchemaPreview({ schema, validationErrors, visible, onToggle }: SchemaPreviewProps) {
  const jsonContent = schema ? JSON.stringify(schema, null, 2) : null;

  return (
    <Collapse
      activeKey={visible ? ['schema-preview'] : []}
      onChange={onToggle}
      style={{ borderRadius: 8, overflow: 'hidden' }}
      items={[
        {
          key: 'schema-preview',
          label: 'Schema Preview',
          children: (
            <div>
              {validationErrors.map((err, idx) => (
                <Alert key={idx} type="error" message={err} style={{ marginBottom: 6 }} showIcon />
              ))}
              {jsonContent ? (
                <pre
                  style={{
                    margin: 0,
                    padding: '8px',
                    background: '#f0f4ff',
                    borderRadius: 6,
                    overflow: 'auto',
                    maxHeight: 300,
                    fontSize: 12,
                  }}
                >
                  <Typography.Text code style={{ whiteSpace: 'pre', fontSize: 11 }}>
                    {jsonContent}
                  </Typography.Text>
                </pre>
              ) : (
                <Alert type="warning" message="Invalid — fix errors to preview" showIcon />
              )}
            </div>
          ),
        },
      ]}
    />
  );
}

export default SchemaPreview;
