import { Form, Input, Select, Button, Switch, Typography, Divider, Space } from 'antd';
import { DeleteOutlined } from '@ant-design/icons';
import type { CanvasNode, CanvasNodeMetadata } from '@canvas/types';
import { BUILT_IN_STEP_TYPES } from '@canvas/types';
import { InfoPanel } from './panels/InfoPanel';
import { FormPanel } from './panels/FormPanel';
import { ConfirmationPanel } from './panels/ConfirmationPanel';
import { ApprovalPanel } from './panels/ApprovalPanel';

export interface CanvasPropertyPanelProps {
  readonly selectedNode: CanvasNode | null;
  readonly allNodeIds: ReadonlyArray<string>;
  readonly onUpdateNode: (nodeId: string, patch: Partial<CanvasNode>) => void;
  readonly onSetInitial: (nodeId: string) => void;
  readonly onToggleTerminal: (nodeId: string) => void;
  readonly onDeleteNode: (nodeId: string) => void;
}

const STEP_TYPE_OPTIONS = BUILT_IN_STEP_TYPES.map((t) => ({
  value: t,
  label: t.charAt(0).toUpperCase() + t.slice(1),
}));

export function CanvasPropertyPanel({
  selectedNode,
  allNodeIds,
  onUpdateNode,
  onSetInitial,
  onToggleTerminal,
  onDeleteNode,
}: CanvasPropertyPanelProps) {
  if (!selectedNode) {
    return (
      <div
        style={{
          width: 240,
          padding: 16,
          background: '#f8faff',
          borderLeft: '1px solid #e6efff',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Typography.Text type="secondary" style={{ fontSize: 13 }}>
          Select a node to edit its properties
        </Typography.Text>
      </div>
    );
  }

  const { id, label, type, description } = selectedNode;

  const isDuplicateId = (newId: string) => newId !== id && allNodeIds.includes(newId);

  return (
    <div
      style={{
        width: 240,
        padding: '12px 16px',
        background: '#f8faff',
        borderLeft: '1px solid #e6efff',
        overflowY: 'auto',
        display: 'flex',
        flexDirection: 'column',
        gap: 4,
      }}
      aria-label="Node properties panel"
    >
      <Typography.Text strong style={{ fontSize: 13, marginBottom: 8, display: 'block' }}>
        Step Properties
      </Typography.Text>

      <Form layout="vertical" size="small">
        {/* Label */}
        <Form.Item label="Label" style={{ marginBottom: 10 }}>
          <Input
            value={label}
            onChange={(e) => onUpdateNode(id, { label: e.target.value })}
            placeholder="Enter step label"
            aria-label="Step label"
          />
        </Form.Item>

        {/* ID */}
        <Form.Item
          label="ID"
          style={{ marginBottom: 10 }}
          validateStatus={isDuplicateId(id) ? 'error' : undefined}
          help={isDuplicateId(id) ? 'ID must be unique' : undefined}
        >
          <Input
            value={id}
            onChange={(e) => {
              const newId = e.target.value.trim();
              if (!isDuplicateId(newId)) {
                onUpdateNode(id, { id: newId } as Partial<CanvasNode>);
              }
            }}
            placeholder="Step identifier"
            aria-label="Step ID"
          />
        </Form.Item>

        {/* Type */}
        <Form.Item label="Type" style={{ marginBottom: 10 }}>
          <Select
            value={type}
            options={STEP_TYPE_OPTIONS}
            onChange={(val) => onUpdateNode(id, { type: val })}
            aria-label="Step type"
            style={{ width: '100%' }}
          />
        </Form.Item>

        {/* Description */}
        <Form.Item label="Description" style={{ marginBottom: 10 }}>
          <Input
            value={description ?? ''}
            onChange={(e) => onUpdateNode(id, { description: e.target.value })}
            placeholder="Optional description"
            aria-label="Step description"
          />
        </Form.Item>

        <Divider style={{ margin: '8px 0' }} />

        {/* Start / Terminal toggles */}
        <Space direction="vertical" style={{ width: '100%' }}>
          <Form.Item label="Mark as Terminal" style={{ marginBottom: 0 }}>
            <Switch
              checked={selectedNode.isTerminal}
              onChange={() => onToggleTerminal(id)}
              aria-label="Mark as Terminal"
              size="small"
            />
          </Form.Item>

          {!selectedNode.isInitial && (
            <Button
              size="small"
              type="default"
              onClick={() => onSetInitial(id)}
              aria-label="Set as start step"
              style={{ width: '100%' }}
            >
              Set as Start
            </Button>
          )}
          {selectedNode.isInitial && (
            <Typography.Text type="success" style={{ fontSize: 12 }}>
              ✓ This is the Start step
            </Typography.Text>
          )}
        </Space>

        <Divider style={{ margin: '8px 0' }} />

        {/* Metadata panel (per step type) */}
        {type === 'info' && (
          <InfoPanel
            metadata={selectedNode.metadata as import('@canvas/types').InfoNodeMetadata}
            onChange={(updated) => onUpdateNode(id, { metadata: updated as CanvasNodeMetadata })}
          />
        )}
        {type === 'form' && (
          <FormPanel
            metadata={selectedNode.metadata as import('@canvas/types').FormNodeMetadata}
            onChange={(updated) => onUpdateNode(id, { metadata: updated as CanvasNodeMetadata })}
          />
        )}
        {type === 'confirmation' && (
          <ConfirmationPanel
            metadata={selectedNode.metadata as import('@canvas/types').ConfirmationNodeMetadata}
            onChange={(updated) => onUpdateNode(id, { metadata: updated as CanvasNodeMetadata })}
          />
        )}
        {type === 'approval' && (
          <ApprovalPanel
            metadata={selectedNode.metadata as import('@canvas/types').ApprovalNodeMetadata}
            onChange={(updated) => onUpdateNode(id, { metadata: updated as CanvasNodeMetadata })}
          />
        )}
        {!BUILT_IN_STEP_TYPES.includes(type as (typeof BUILT_IN_STEP_TYPES)[number]) && (
          <Typography.Text type="warning" style={{ fontSize: 12 }}>
            Unknown step type — no metadata panel available.
          </Typography.Text>
        )}

        <Divider style={{ margin: '8px 0' }} />

        {/* Delete button */}
        <Button
          danger
          icon={<DeleteOutlined />}
          size="small"
          onClick={() => onDeleteNode(id)}
          style={{ width: '100%' }}
          aria-label={`Delete step ${label}`}
        >
          Delete Step
        </Button>
      </Form>
    </div>
  );
}

export default CanvasPropertyPanel;
