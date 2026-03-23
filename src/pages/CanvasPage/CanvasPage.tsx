import '@xyflow/react/dist/style.css';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ReactFlow,
  Background,
  Controls,
  ReactFlowProvider,
  useReactFlow,
  type NodeChange,
  type EdgeChange,
  type OnNodesChange,
  type OnEdgesChange,
  type Connection,
} from '@xyflow/react';
import { message, Alert } from 'antd';
import { nanoid } from 'nanoid';

import type { CanvasEdge, CanvasNode } from '@canvas/types';
import { createEmptyCanvasState, BUILT_IN_STEP_TYPES } from '@canvas/types';
import {
  hasCycle,
  canvasStateToWorkflowSchema,
  getValidationErrors,
  importFromJson,
  exportToJson,
} from '@canvas/transform';
import { useCanvasHistory } from '@canvas/hooks/useCanvasHistory';
import { useCanvasPersistence } from '@canvas/hooks/useCanvasPersistence';
import { StepNode } from '@canvas/nodes';
import { ConditionEdge } from '@canvas/edges';
import { CanvasPalette } from '../../components/CanvasPalette';
import { CanvasPropertyPanel } from '../../components/CanvasPropertyPanel';
import { CanvasToolbar } from '../../components/CanvasToolbar';
import { SchemaPreview } from '../../components/SchemaPreview';
import type { WorkflowSchema } from '@workflow/types';

const NODE_TYPES = { step: StepNode };
const EDGE_TYPES = { condition: ConditionEdge };

const DEFAULT_SCHEMA_ID = 'canvas-workflow';

function buildDefaultMetadata(type: string) {
  switch (type) {
    case 'info':
      return { type: 'info' as const, content: '' };
    case 'form':
      return { type: 'form' as const, fields: [] };
    case 'confirmation':
      return { type: 'confirmation' as const, sections: [] };
    case 'approval':
      return { type: 'approval' as const, question: '' };
    default:
      return { type };
  }
}

function CanvasPageInner() {
  const { screenToFlowPosition } = useReactFlow();
  const reactFlowWrapper = useRef<HTMLDivElement>(null);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);

  const { history, dispatch, canUndo, canRedo } = useCanvasHistory(
    createEmptyCanvasState(DEFAULT_SCHEMA_ID),
  );

  const { present } = history;
  const { nodes, edges } = present;

  // ── localStorage persistence ──────────────────────────────────────────────
  const { wasRestored, save, loadSaved } = useCanvasPersistence(DEFAULT_SCHEMA_ID);

  // Restore saved state on mount (runs once)
  useEffect(() => {
    if (wasRestored) {
      const saved = loadSaved(DEFAULT_SCHEMA_ID);
      if (saved) {
        dispatch({ type: 'RESTORE', state: saved });
        void message.success('Previous canvas session restored.');
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Auto-save on every state change (debounced inside the hook)
  useEffect(() => {
    save(present);
  }, [present, save]);

  // ── Cycle detection (live) ────────────────────────────────────────────────
  const cycleDetected = useMemo(() => hasCycle(nodes, edges), [nodes, edges]);

  // ── Convert domain nodes/edges to React Flow format ───────────────────────
  const rfNodes = useMemo(
    () =>
      nodes.map((n) => ({
        id: n.id,
        type: 'step',
        position: n.position,
        data: {
          canvasNode: n,
          isSelected: n.id === selectedNodeId,
          hasCycle: cycleDetected,
          onDelete: (nodeId: string) => dispatch({ type: 'REMOVE_NODE', nodeId }),
          onSetInitial: (nodeId: string) => dispatch({ type: 'SET_INITIAL', nodeId }),
          onToggleTerminal: (nodeId: string) => dispatch({ type: 'TOGGLE_TERMINAL', nodeId }),
        },
        selected: n.id === selectedNodeId,
      })),
    [nodes, selectedNodeId, cycleDetected, dispatch],
  );

  const rfEdges = useMemo(
    () =>
      edges.map((e) => ({
        id: e.id,
        source: e.sourceNodeId,
        target: e.targetNodeId,
        type: 'condition',
        label: e.conditionLabel,
        data: {
          canvasEdge: e,
          onUpdateCondition: (edgeId: string, label: string) =>
            dispatch({ type: 'UPDATE_EDGE', edgeId, conditionLabel: label }),
          onDelete: (edgeId: string) => dispatch({ type: 'REMOVE_EDGE', edgeId }),
        },
      })),
    [edges, dispatch],
  );

  // ── Selected node ─────────────────────────────────────────────────────────
  const selectedNode = selectedNodeId ? (nodes.find((n) => n.id === selectedNodeId) ?? null) : null;

  // ── Handlers ─────────────────────────────────────────────────────────────

  const onNodesChange: OnNodesChange = useCallback(
    (changes: NodeChange[]) => {
      for (const change of changes) {
        if (change.type === 'position' && change.position) {
          dispatch({
            type: 'MOVE_NODE',
            nodeId: change.id,
            position: change.position,
          });
        }
        if (change.type === 'remove') {
          dispatch({ type: 'REMOVE_NODE', nodeId: change.id });
          setSelectedNodeId((prev) => (prev === change.id ? null : prev));
        }
        if (change.type === 'select') {
          if (change.selected) {
            setSelectedNodeId(change.id);
          } else {
            setSelectedNodeId((prev) => (prev === change.id ? null : prev));
          }
        }
      }
    },
    [dispatch],
  );

  const onEdgesChange: OnEdgesChange = useCallback(
    (changes: EdgeChange[]) => {
      for (const change of changes) {
        if (change.type === 'remove') {
          dispatch({ type: 'REMOVE_EDGE', edgeId: change.id });
        }
      }
    },
    [dispatch],
  );

  const onConnect = useCallback(
    (params: Connection) => {
      if (params.source === params.target) {
        void message.error('A step cannot connect to itself.');
        return;
      }
      const newEdge: CanvasEdge = {
        id: nanoid(8),
        sourceNodeId: params.source,
        targetNodeId: params.target,
        conditionLabel: '',
      };
      dispatch({ type: 'ADD_EDGE', edge: newEdge });
    },
    [dispatch],
  );

  const onDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  }, []);

  const onDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      const stepType = e.dataTransfer.getData('stepType');
      if (!stepType || !BUILT_IN_STEP_TYPES.includes(stepType as never)) return;

      const position = screenToFlowPosition({ x: e.clientX, y: e.clientY });

      const newNode: CanvasNode = {
        id: nanoid(8),
        type: stepType,
        label: `New ${stepType.charAt(0).toUpperCase() + stepType.slice(1)} Step`,
        position,
        metadata: buildDefaultMetadata(stepType),
        isInitial: nodes.length === 0,
        isTerminal: false,
      };

      dispatch({ type: 'ADD_NODE', node: newNode });
    },
    [screenToFlowPosition, dispatch, nodes.length],
  );

  // ── Property panel callbacks ──────────────────────────────────────────────

  const handleUpdateNode = useCallback(
    (nodeId: string, patch: Partial<CanvasNode>) => {
      dispatch({ type: 'UPDATE_NODE', nodeId, patch });
    },
    [dispatch],
  );

  const allNodeIds = nodes.map((n) => n.id);

  // ── Schema derivation for toolbar ─────────────────────────────────────────
  const validationErrors = useMemo(() => getValidationErrors(present), [present]);
  const [schemaPreviewVisible, setSchemaPreviewVisible] = useState(false);

  const currentSchema = useMemo((): WorkflowSchema | null => {
    try {
      return canvasStateToWorkflowSchema(present);
    } catch {
      return null;
    }
  }, [present]);

  // ── Toolbar handlers ──────────────────────────────────────────────────────
  const handleExportJson = useCallback(async () => {
    try {
      await exportToJson(present);
      void message.success('Schema exported and copied to clipboard.');
    } catch (e) {
      void message.error(e instanceof Error ? e.message : 'Export failed.');
    }
  }, [present]);

  const handleImportJson = useCallback(
    (json: string) => {
      try {
        const restored = importFromJson(json, DEFAULT_SCHEMA_ID);
        dispatch({ type: 'RESTORE', state: restored });
        void message.success('Workflow imported successfully.');
      } catch (e) {
        void message.error(e instanceof Error ? e.message : 'Import failed.');
      }
    },
    [dispatch],
  );

  const handleClear = useCallback(() => {
    dispatch({ type: 'CLEAR' });
    setSelectedNodeId(null);
  }, [dispatch]);

  return (
    <div style={{ display: 'flex', height: '100%', width: '100%', flexDirection: 'column' }}>
      {/* Toolbar */}
      <CanvasToolbar
        canUndo={canUndo}
        canRedo={canRedo}
        onUndo={() => dispatch({ type: 'UNDO' })}
        onRedo={() => dispatch({ type: 'REDO' })}
        currentSchema={currentSchema}
        validationErrors={validationErrors}
        onExportJson={() => void handleExportJson()}
        onImportJson={handleImportJson}
        onRunWorkflow={(schema) => {
          // Run workflow — parent App.tsx handles tab switching via onRunWorkflow prop
          void message.info(`Workflow "${schema.id}" ready to run.`);
        }}
        onClear={handleClear}
      />

      {/* Cycle / validation warning banner */}
      {cycleDetected && (
        <Alert
          type="warning"
          message="The workflow contains a circular connection. Remove the cycle before exporting."
          banner
          closable={false}
          style={{ flexShrink: 0 }}
        />
      )}

      <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
        {/* Left: step palette */}
        <CanvasPalette />

        {/* Center: React Flow canvas */}
        <div
          ref={reactFlowWrapper}
          style={{ flex: 1, position: 'relative', display: 'flex', flexDirection: 'column' }}
        >
          <div style={{ flex: 1 }}>
            <ReactFlow
              nodes={rfNodes}
              edges={rfEdges}
              nodeTypes={NODE_TYPES}
              edgeTypes={EDGE_TYPES}
              onNodesChange={onNodesChange}
              onEdgesChange={onEdgesChange}
              onConnect={onConnect}
              onDrop={onDrop}
              onDragOver={onDragOver}
              snapToGrid
              snapGrid={[15, 15]}
              fitView
              deleteKeyCode="Delete"
            >
              <Background />
              <Controls />
            </ReactFlow>
          </div>
          {/* Schema preview collapsible (bottom of canvas) */}
          <div style={{ padding: '0 8px 8px', flexShrink: 0 }}>
            <SchemaPreview
              schema={currentSchema}
              validationErrors={validationErrors}
              visible={schemaPreviewVisible}
              onToggle={() => setSchemaPreviewVisible((v) => !v)}
            />
          </div>
        </div>

        {/* Right: property panel */}
        <CanvasPropertyPanel
          selectedNode={selectedNode}
          allNodeIds={allNodeIds}
          onUpdateNode={handleUpdateNode}
          onSetInitial={(nodeId) => dispatch({ type: 'SET_INITIAL', nodeId })}
          onToggleTerminal={(nodeId) => dispatch({ type: 'TOGGLE_TERMINAL', nodeId })}
          onDeleteNode={(nodeId) => {
            dispatch({ type: 'REMOVE_NODE', nodeId });
            setSelectedNodeId(null);
          }}
        />
      </div>
    </div>
  );
}

export function CanvasPage() {
  return (
    <ReactFlowProvider>
      <CanvasPageInner />
    </ReactFlowProvider>
  );
}

export default CanvasPage;
