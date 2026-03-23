import { Card, Tag, Typography } from 'antd';
import { BUILT_IN_STEP_TYPES } from '@canvas/types';

const STEP_TYPE_META: Record<string, { color: string; label: string; description: string }> = {
  info: { color: 'blue', label: 'Info', description: 'Display information to the user' },
  form: { color: 'purple', label: 'Form', description: 'Collect input from the user' },
  confirmation: { color: 'orange', label: 'Confirmation', description: 'Review before proceeding' },
  approval: { color: 'cyan', label: 'Approval', description: 'Require explicit approval' },
};

export interface CanvasPaletteProps {
  /** Not used directly — dragging is handled via HTML5 drag API */
  className?: string;
}

export function CanvasPalette({ className }: CanvasPaletteProps) {
  const handleDragStart = (e: React.DragEvent<HTMLDivElement>, stepType: string) => {
    e.dataTransfer.setData('stepType', stepType);
    e.dataTransfer.effectAllowed = 'move';
  };

  return (
    <div
      className={className}
      style={{
        width: 180,
        padding: '12px 8px',
        display: 'flex',
        flexDirection: 'column',
        gap: 8,
        background: '#f8faff',
        borderRight: '1px solid #e6efff',
        overflowY: 'auto',
      }}
      aria-label="Step type palette"
    >
      <Typography.Text
        strong
        style={{
          fontSize: 12,
          color: '#888',
          textTransform: 'uppercase',
          letterSpacing: 0.5,
          padding: '0 4px',
        }}
      >
        Step Types
      </Typography.Text>
      <ul
        style={{
          listStyle: 'none',
          margin: 0,
          padding: 0,
          display: 'flex',
          flexDirection: 'column',
          gap: 6,
        }}
      >
        {BUILT_IN_STEP_TYPES.map((type) => {
          const meta = STEP_TYPE_META[type];
          return (
            <li key={type}>
              <div
                draggable
                onDragStart={(e) => handleDragStart(e, type)}
                style={{ cursor: 'grab' }}
                aria-label={`Drag to add ${meta.label} step`}
              >
                <Card
                  size="small"
                  styles={{
                    body: { padding: '8px 10px' },
                  }}
                  style={{ borderColor: '#e6efff', userSelect: 'none' }}
                  hoverable
                >
                  <Tag color={meta.color} style={{ marginBottom: 4, textTransform: 'capitalize' }}>
                    {meta.label}
                  </Tag>
                  <Typography.Text style={{ display: 'block', fontSize: 11, color: '#888' }}>
                    {meta.description}
                  </Typography.Text>
                </Card>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export default CanvasPalette;
