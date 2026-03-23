import { BaseEdge, EdgeLabelRenderer, getBezierPath, type EdgeProps } from '@xyflow/react';
import { Button, Input, Tooltip } from 'antd';
import { DeleteOutlined } from '@ant-design/icons';
import type { ConditionEdgeData } from '@canvas/types';

export function ConditionEdge({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  data,
  selected,
}: EdgeProps) {
  const edgeData = data as unknown as ConditionEdgeData;
  const { canvasEdge, onUpdateCondition, onDelete } = edgeData;

  const [edgePath, labelX, labelY] = getBezierPath({
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
  });

  return (
    <>
      <BaseEdge
        id={id}
        path={edgePath}
        style={{
          stroke: selected ? '#1677ff' : '#b0bec5',
          strokeWidth: selected ? 2 : 1.5,
        }}
      />
      <EdgeLabelRenderer>
        <div
          style={{
            position: 'absolute',
            transform: `translate(-50%, -50%) translate(${labelX}px,${labelY}px)`,
            display: 'flex',
            alignItems: 'center',
            gap: 4,
            pointerEvents: 'all',
          }}
          className="nodrag nopan"
        >
          <Input
            size="small"
            value={canvasEdge.conditionLabel ?? ''}
            placeholder="condition (optional)"
            onChange={(e) => onUpdateCondition(canvasEdge.id, e.target.value)}
            style={{ width: 140, fontSize: 11 }}
            aria-label="Edge condition label"
          />
          <Tooltip title="Delete connection">
            <Button
              type="text"
              size="small"
              danger
              icon={<DeleteOutlined />}
              onClick={() => onDelete(canvasEdge.id)}
              aria-label="Delete connection"
              style={{ padding: '0 4px', minWidth: 22, height: 22 }}
            />
          </Tooltip>
        </div>
      </EdgeLabelRenderer>
    </>
  );
}

export default ConditionEdge;
