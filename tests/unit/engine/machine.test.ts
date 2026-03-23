import { describe, it, expect } from 'vitest';
import { createActor } from 'xstate';
import { buildWorkflowMachine, clearForwardState } from '@workflow/engine/machine';
import type { WorkflowSchema } from '@workflow/types';

// ── Test schema ───────────────────────────────────────────────────────────────

const linearSchema: WorkflowSchema = {
  id: 'linear',
  initialStep: 's1',
  steps: [
    { id: 's1', type: 'form', label: 'Step 1', transitions: [{ target: 's2' }] },
    { id: 's2', type: 'form', label: 'Step 2', transitions: [{ target: 's3' }] },
    { id: 's3', type: 'form', label: 'Step 3', terminal: true, transitions: [] },
  ],
};

// ── clearForwardState tests ───────────────────────────────────────────────────

describe('clearForwardState', () => {
  it('clears data for steps after the navigation point', () => {
    const stepData = { s1: { a: 1 }, s2: { b: 2 }, s3: { c: 3 } };
    const history = ['s1', 's2'];
    const result = clearForwardState(stepData, history, 's2');
    expect(result).toEqual({ s1: { a: 1 }, s2: { b: 2 } });
  });

  it('clears all forward data when going back to the first step', () => {
    const stepData = { s1: { a: 1 }, s2: { b: 2 }, s3: { c: 3 } };
    const history = ['s1'];
    const result = clearForwardState(stepData, history, 's1');
    expect(result).toEqual({ s1: { a: 1 } });
  });

  it('preserves all data when the navigation point is the last in history', () => {
    const stepData = { s1: { a: 1 }, s2: { b: 2 } };
    const history = ['s1', 's2'];
    const result = clearForwardState(stepData, history, 's2');
    expect(result['s1']).toBeDefined();
    expect(result['s2']).toBeDefined();
  });
});

// ── buildWorkflowMachine tests ────────────────────────────────────────────────

describe('buildWorkflowMachine', () => {
  it('creates a machine that starts at the initial step', () => {
    const machine = buildWorkflowMachine(linearSchema);
    const actor = createActor(machine, { input: { schema: linearSchema } });
    actor.start();
    expect(actor.getSnapshot().context.currentStepId).toBe('s1');
    actor.stop();
  });

  it('advances to the next step on NEXT event', () => {
    const machine = buildWorkflowMachine(linearSchema);
    const actor = createActor(machine, { input: { schema: linearSchema } });
    actor.start();
    actor.send({ type: 'NEXT' });
    expect(actor.getSnapshot().context.currentStepId).toBe('s2');
    actor.stop();
  });

  it('does not advance when no matching transition', () => {
    // s3 is terminal — canAdvance guard should prevent NEXT
    const machine = buildWorkflowMachine(linearSchema);
    const actor = createActor(machine, { input: { schema: linearSchema } });
    actor.start();
    actor.send({ type: 'NEXT' }); // s1 → s2
    actor.send({ type: 'NEXT' }); // s2 → s3
    actor.send({ type: 'NEXT' }); // s3 has no transitions, guard fails — stays
    expect(actor.getSnapshot().context.currentStepId).toBe('s3');
    actor.stop();
  });

  it('adds to history on advance', () => {
    const machine = buildWorkflowMachine(linearSchema);
    const actor = createActor(machine, {
      input: { schema: linearSchema },
    });
    actor.start();
    actor.send({ type: 'NEXT' });
    expect(actor.getSnapshot().context.history).toContain('s1');
    actor.stop();
  });

  it('goes back on BACK event', () => {
    const machine = buildWorkflowMachine(linearSchema);
    const actor = createActor(machine, { input: { schema: linearSchema } });
    actor.start();
    actor.send({ type: 'NEXT' }); // s1 → s2
    actor.send({ type: 'BACK' }); // s2 → s1
    expect(actor.getSnapshot().context.currentStepId).toBe('s1');
    actor.stop();
  });

  it('does not go back when history is empty', () => {
    const machine = buildWorkflowMachine(linearSchema);
    const actor = createActor(machine, { input: { schema: linearSchema } });
    actor.start();
    actor.send({ type: 'BACK' }); // guard fails — stays at s1
    expect(actor.getSnapshot().context.currentStepId).toBe('s1');
    actor.stop();
  });

  it('updates step data on UPDATE_STEP_DATA event', () => {
    const machine = buildWorkflowMachine(linearSchema);
    const actor = createActor(machine, { input: { schema: linearSchema } });
    actor.start();
    actor.send({ type: 'UPDATE_STEP_DATA', data: { name: 'Alice' } });
    expect(actor.getSnapshot().context.stepData['s1']).toEqual({ name: 'Alice' });
    actor.stop();
  });

  it('transitions to complete state on COMPLETE event', () => {
    const machine = buildWorkflowMachine(linearSchema);
    const actor = createActor(machine, { input: { schema: linearSchema } });
    actor.start();
    actor.send({ type: 'COMPLETE' });
    expect(actor.getSnapshot().status).toBe('done');
    actor.stop();
  });

  it('clears forward step data when navigating BACK', () => {
    const machine = buildWorkflowMachine(linearSchema);
    const actor = createActor(machine, { input: { schema: linearSchema } });
    actor.start();
    actor.send({ type: 'UPDATE_STEP_DATA', data: { val: 1 } });
    actor.send({ type: 'NEXT' }); // s1 → s2
    actor.send({ type: 'UPDATE_STEP_DATA', data: { val: 2 } }); // save s2 data
    actor.send({ type: 'BACK' }); // s2 → s1 — clearForwardState clears s2 data
    // Data for s2 should be cleared
    expect(actor.getSnapshot().context.stepData['s2']).toBeUndefined();
    // Data for s1 should still be present
    expect(actor.getSnapshot().context.stepData['s1']).toBeDefined();
    actor.stop();
  });
});
