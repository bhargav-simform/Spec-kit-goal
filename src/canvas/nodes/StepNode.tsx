import { Handle, Position, type NodeProps } from '@xyflow/react';
import { Tag, Typography, Button, Tooltip, Dropdown } from 'antd';
import type { MenuProps } from 'antd';
import { DeleteOutlined } from '@ant-design/icons';
import type { StepNodeData } from '@canvas/types';
import { BUILT_IN_STEP_TYPES } from '@canvas/types';

const STEP_TYPE_COLORS: Record<string, string> = {
  info: 'blue',
  form: 'purple',
  confirmation: 'orange',
  approval: 'cyan',
};

export function StepNode({ data }: NodeProps) {
  const nodeData = data as unknown as StepNodeData;
  const { canvasNode, onDelete, onSetInitial, onToggleTerminal } = nodeData;
  const { label, type } = canvasNode;

  const tagColor = STEP_TYPE_COLORS[type] ?? 'default';

  const contextMenuItems: MenuProps['items'] = [
    {
      key: 'set-initial',
      label: 'Set as Start',
      disabled: canvasNode.isInitial,
      onClick: () => onSetInitial(canvasNode.id),
    },
    {
      key: 'toggle-terminal',
      label: canvasNode.isTerminal ? 'Unmark as End' : 'Mark as End',
      onClick: () => onToggleTerminal(canvasNode.id),
    },
  ];

  return (
    <Dropdown menu={{ items: contextMenuItems }} trigger={['contextMenu']}>
      <div
        style={{
          padding: '10px 14px',
          borderRadius: 8,
          backgroundColor: '#ffffff',
          border: `2px solid ${
            canvasNode.isInitial ? '#1677ff' : canvasNode.isTerminal ? '#52c41a' : '#e6efff'
          }`,
          minWidth: 140,
          maxWidth: 200,
          boxShadow: '0 1px 4px rgba(0,0,0,0.06)',
          position: 'relative',
        }}
      >
        {/* Input port (top) */}
        <Handle
          type="target"
          position={Position.Top}
          aria-label={`Input port for ${label}`}
          style={{ background: '#1677ff', width: 10, height: 10 }}
        />

        {/* Start / End badges */}
        <div style={{ display: 'flex', gap: 4, marginBottom: 4, flexWrap: 'wrap' }}>
          {canvasNode.isInitial && (
            <Tag color="#1677ff" style={{ fontSize: 10, margin: 0 }}>
              Start
            </Tag>
          )}
          {canvasNode.isTerminal && (
            <Tag color="#52c41a" style={{ fontSize: 10, margin: 0 }}>
              End
            </Tag>
          )}
        </div>

        {/* Unknown type indicator */}
        {!BUILT_IN_STEP_TYPES.includes(type as (typeof BUILT_IN_STEP_TYPES)[number]) && (
          <div style={{ marginBottom: 4 }}>
            <Tag color="warning" style={{ fontSize: 10, margin: 0 }}>
              Unknown Type
            </Tag>
          </div>
        )}

        {/* Step type badge */}
        <div style={{ marginBottom: 6 }}>
          <Tag color={tagColor} style={{ textTransform: 'capitalize', fontSize: 11 }}>
            {type}
          </Tag>
        </div>

        {/* Label */}
        <Typography.Text
          style={{ display: 'block', fontWeight: 500, fontSize: 13, marginBottom: 8 }}
          ellipsis={{ tooltip: label }}
        >
          {label}
        </Typography.Text>

        {/* Delete button */}
        <Tooltip title="Delete step">
          <Button
            type="text"
            size="small"
            danger
            icon={<DeleteOutlined />}
            onClick={() => onDelete(canvasNode.id)}
            style={{
              position: 'absolute',
              top: 6,
              right: 6,
              padding: '0 4px',
              height: 20,
              minWidth: 20,
            }}
            aria-label={`Delete step ${label}`}
          />
        </Tooltip>

        {/* Output port (bottom) */}
        <Handle
          type="source"
          position={Position.Bottom}
          aria-label={`Output port for ${label}`}
          style={{ background: '#1677ff', width: 10, height: 10 }}
        />
      </div>
    </Dropdown>
  );
}

export default StepNode;
