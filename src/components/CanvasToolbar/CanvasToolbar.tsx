import { Button, Badge, Space, Tooltip, Upload } from 'antd';
import {
  UndoOutlined,
  RedoOutlined,
  DownloadOutlined,
  UploadOutlined,
  CaretRightOutlined,
  DeleteOutlined,
} from '@ant-design/icons';
import type { WorkflowSchema } from '@workflow/types';

export interface CanvasToolbarProps {
  readonly canUndo: boolean;
  readonly canRedo: boolean;
  readonly onUndo: () => void;
  readonly onRedo: () => void;
  readonly currentSchema: WorkflowSchema | null;
  readonly validationErrors: ReadonlyArray<string>;
  readonly onExportJson: () => void;
  readonly onImportJson: (json: string) => void;
  readonly onRunWorkflow: (schema: WorkflowSchema) => void;
  readonly onClear: () => void;
}

export function CanvasToolbar({
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  currentSchema,
  validationErrors,
  onExportJson,
  onImportJson,
  onRunWorkflow,
  onClear,
}: CanvasToolbarProps) {
  const hasErrors = validationErrors.length > 0;

  const handleImportFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target?.result;
      if (typeof text === 'string') {
        onImportJson(text);
      }
    };
    reader.readAsText(file);
    // Return false to prevent Ant Design Upload from auto-uploading
    return false;
  };

  return (
    <div
      style={{
        padding: '8px 12px',
        background: '#f0f4ff',
        borderBottom: '1px solid #e6efff',
        display: 'flex',
        alignItems: 'center',
        gap: 8,
        flexShrink: 0,
      }}
      aria-label="Canvas toolbar"
    >
      <Space size={4}>
        {/* Undo */}
        <Tooltip title="Undo">
          <Button
            size="small"
            icon={<UndoOutlined />}
            disabled={!canUndo}
            onClick={onUndo}
            aria-label="Undo"
          />
        </Tooltip>

        {/* Redo */}
        <Tooltip title="Redo">
          <Button
            size="small"
            icon={<RedoOutlined />}
            disabled={!canRedo}
            onClick={onRedo}
            aria-label="Redo"
          />
        </Tooltip>

        {/* Export JSON */}
        <Tooltip title={hasErrors ? 'Fix errors before exporting' : 'Export JSON'}>
          <Badge count={validationErrors.length} size="small">
            <Button
              size="small"
              icon={<DownloadOutlined />}
              disabled={hasErrors}
              onClick={onExportJson}
              aria-label="Export JSON"
            >
              Export
            </Button>
          </Badge>
        </Tooltip>

        {/* Import JSON */}
        <Upload accept=".json" showUploadList={false} beforeUpload={handleImportFile}>
          <Button size="small" icon={<UploadOutlined />} aria-label="Import JSON">
            Import
          </Button>
        </Upload>

        {/* Run Workflow */}
        <Tooltip title={!currentSchema ? 'Fix errors before running' : 'Run Workflow'}>
          <Button
            size="small"
            type="primary"
            icon={<CaretRightOutlined />}
            disabled={!currentSchema}
            onClick={() => currentSchema && onRunWorkflow(currentSchema)}
            aria-label="Run Workflow"
          >
            Run
          </Button>
        </Tooltip>

        {/* Clear */}
        <Tooltip title="Clear canvas">
          <Button
            size="small"
            danger
            icon={<DeleteOutlined />}
            onClick={onClear}
            aria-label="Clear canvas"
          >
            Clear
          </Button>
        </Tooltip>
      </Space>
    </div>
  );
}

export default CanvasToolbar;
