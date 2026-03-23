import type { WorkflowSchema, StepDefinition } from '@workflow/types';
import { validateSchema } from '@workflow/engine/validator';
import {
  CanvasExportError,
  type CanvasEdge,
  type CanvasNode,
  type CanvasNodeMetadata,
  type CanvasState,
  type FormFieldDef,
  type ConfirmationSectionDef,
} from './types';

// ── Cycle detection (DFS) ─────────────────────────────────────────────────────

/**
 * Returns true if the directed graph formed by edges contains a cycle.
 * O(V + E), iterative white-grey-black DFS.
 */
export function hasCycle(
  nodes: ReadonlyArray<CanvasNode>,
  edges: ReadonlyArray<CanvasEdge>,
): boolean {
  const adjacency = new Map<string, string[]>();
  for (const node of nodes) adjacency.set(node.id, []);
  for (const edge of edges) {
    const neighbours = adjacency.get(edge.sourceNodeId);
    if (neighbours) neighbours.push(edge.targetNodeId);
  }

  const WHITE = 0,
    GRAY = 1,
    BLACK = 2;
  const color = new Map<string, number>(nodes.map((n) => [n.id, WHITE]));

  function dfs(nodeId: string): boolean {
    color.set(nodeId, GRAY);
    for (const neighbour of adjacency.get(nodeId) ?? []) {
      const c = color.get(neighbour);
      if (c === GRAY) return true;
      if (c === WHITE && dfs(neighbour)) return true;
    }
    color.set(nodeId, BLACK);
    return false;
  }

  for (const node of nodes) {
    if (color.get(node.id) === WHITE && dfs(node.id)) return true;
  }
  return false;
}

// ── CanvasState → WorkflowSchema ──────────────────────────────────────────────

/**
 * Converts a CanvasState to a WorkflowSchema for the existing runtime.
 *
 * @throws {CanvasExportError} for structural canvas validation failures.
 * @throws {WorkflowSchemaError} if the produced schema fails `validateSchema`.
 */
export function canvasStateToWorkflowSchema(state: CanvasState): WorkflowSchema {
  if (state.nodes.length === 0) {
    throw new CanvasExportError('NO_NODES', 'Add at least one step to create a workflow.');
  }

  const initialNodes = state.nodes.filter((n) => n.isInitial);
  if (initialNodes.length === 0) {
    throw new CanvasExportError(
      'MISSING_INITIAL',
      'Set one step as the starting step before exporting.',
    );
  }

  const terminalNodes = state.nodes.filter((n) => n.isTerminal);
  if (terminalNodes.length === 0) {
    throw new CanvasExportError(
      'MISSING_TERMINAL',
      'Mark at least one step as the end step before exporting.',
    );
  }

  const ids = state.nodes.map((n) => n.id);
  if (ids.length !== new Set(ids).size) {
    throw new CanvasExportError('DUPLICATE_IDS', 'All step IDs must be unique.');
  }

  if (hasCycle(state.nodes, state.edges)) {
    throw new CanvasExportError(
      'CYCLE_DETECTED',
      'The workflow contains a circular connection. Remove the cycle before exporting.',
    );
  }

  const steps: StepDefinition[] = state.nodes.map((node) => {
    const outgoing = state.edges.filter((e) => e.sourceNodeId === node.id);

    const transitions = outgoing.map((edge) => ({
      target: edge.targetNodeId,
      // condition functions omitted in this phase (string labels only)
    }));

    // Extract metadata without the discriminant `type` key
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { type: _metaType, ...metadataRest } = node.metadata as CanvasNodeMetadata & {
      [key: string]: unknown;
    };

    const metadata: Record<string, unknown> = { ...metadataRest };

    // Embed condition labels in metadata for reference (not executable)
    if (outgoing.some((e) => e.conditionLabel)) {
      metadata.__conditionLabels = Object.fromEntries(
        outgoing.filter((e) => e.conditionLabel).map((e) => [e.targetNodeId, e.conditionLabel]),
      );
    }

    const step: StepDefinition = {
      id: node.id,
      type: node.type,
      label: node.label,
      ...(node.description ? { description: node.description } : {}),
      ...(node.isTerminal ? { terminal: true } : {}),
      transitions,
      ...(Object.keys(metadata).length > 0 ? { metadata } : {}),
    };

    return step;
  });

  const schema: WorkflowSchema = {
    id: state.schemaId,
    initialStep: initialNodes[0].id,
    steps,
  };

  // Final validation with existing runtime validator
  validateSchema(schema);

  return schema;
}

// ── WorkflowSchema → CanvasState (import) ────────────────────────────────────

const GRID_COLS = 3;
const NODE_SPACING_X = 250;
const NODE_SPACING_Y = 180;

/**
 * Reconstructs a CanvasState from a WorkflowSchema JSON string.
 * Positions nodes in a simple grid layout.
 *
 * @throws {CanvasExportError} if the JSON is invalid or schema validation fails.
 */
export function importFromJson(json: string, schemaId?: string): CanvasState {
  let parsed: unknown;
  try {
    parsed = JSON.parse(json) as unknown;
  } catch {
    throw new CanvasExportError('VALIDATION_FAILED', 'Invalid JSON: could not parse the file.');
  }

  // Run the existing schema validator (throws WorkflowSchemaError on failure)
  const schema = parsed as WorkflowSchema;
  validateSchema(schema);

  const nodes: CanvasNode[] = schema.steps.map((step, idx) => {
    const col = idx % GRID_COLS;
    const row = Math.floor(idx / GRID_COLS);

    // Reconstruct metadata from the exported metadata + step type
    const rawMeta = (step.metadata ?? {}) as Record<string, unknown>;
    const metadata = buildMetadataFromStep(step.type, rawMeta);

    return {
      id: step.id,
      type: step.type,
      label: step.label,
      ...(step.description ? { description: step.description } : {}),
      position: { x: col * NODE_SPACING_X + 60, y: row * NODE_SPACING_Y + 60 },
      metadata,
      isInitial: step.id === schema.initialStep,
      isTerminal: step.terminal === true,
    };
  });

  // Note: edges (TransitionRules) cannot be reliably reconstructed as CanvasEdges
  // because condition functions are stripped on export. We reconstruct structural edges
  // from the transitions array.
  const edges: CanvasEdge[] = [];
  for (const step of schema.steps) {
    for (let i = 0; i < step.transitions.length; i++) {
      const t = step.transitions[i];
      edges.push({
        id: `edge-${step.id}-${t.target}-${i}`,
        sourceNodeId: step.id,
        targetNodeId: t.target,
      });
    }
  }

  return {
    schemaId: schemaId ?? schema.id,
    nodes,
    edges,
    viewport: { x: 0, y: 0, zoom: 1 },
    lastModified: new Date().toISOString(),
  };
}

function buildMetadataFromStep(type: string, raw: Record<string, unknown>): CanvasNodeMetadata {
  switch (type) {
    case 'info':
      return { type: 'info', content: (raw.content as string) ?? '' };
    case 'form':
      return {
        type: 'form',
        fields: Array.isArray(raw.fields) ? (raw.fields as FormFieldDef[]) : [],
      };
    case 'confirmation':
      return {
        type: 'confirmation',
        sections: Array.isArray(raw.sections) ? (raw.sections as ConfirmationSectionDef[]) : [],
      };
    case 'approval':
      return { type: 'approval', question: (raw.question as string) ?? '' };
    default:
      return { type, ...raw };
  }
}

// ── Export to JSON ────────────────────────────────────────────────────────────

/**
 * Converts canvas state to JSON, copies to clipboard, and triggers a file download.
 *
 * @throws {CanvasExportError} if the canvas state is invalid for export.
 */
export async function exportToJson(state: CanvasState): Promise<void> {
  const schema = canvasStateToWorkflowSchema(state);
  const json = JSON.stringify(schema, null, 2);

  // Copy to clipboard (gracefully degrades if clipboard API unavailable)
  try {
    await navigator.clipboard.writeText(json);
  } catch {
    // clipboard API not available in some environments — continue to download
  }

  // Trigger file download
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${state.schemaId}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

// ── Validation errors (non-throwing helper for UI) ────────────────────────────

const VALIDATION_MESSAGES: Record<string, string> = {
  NO_NODES: 'Add at least one step to create a workflow.',
  MISSING_INITIAL: 'Set one step as the starting step before exporting.',
  MISSING_TERMINAL: 'Mark at least one step as the end step before exporting.',
  DUPLICATE_IDS: 'All step IDs must be unique.',
  CYCLE_DETECTED: 'The workflow contains a circular connection. Remove the cycle before exporting.',
  VALIDATION_FAILED: 'Schema validation failed.',
};

/**
 * Returns an array of human-readable validation error messages for the given CanvasState.
 * Returns an empty array when the state is valid for export.
 */
export function getValidationErrors(state: CanvasState): string[] {
  try {
    canvasStateToWorkflowSchema(state);
    return [];
  } catch (e) {
    if (e instanceof CanvasExportError) {
      return [VALIDATION_MESSAGES[e.reason] ?? e.message];
    }
    if (e instanceof Error) return [e.message];
    return ['Unknown validation error.'];
  }
}
