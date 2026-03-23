import { describe, it, expect, vi } from 'vitest';
import { ComponentRegistry } from '@workflow/registry/ComponentRegistry';
import type { StepComponent } from '@workflow/types';

const MockComponent: StepComponent = vi.fn(() => null);
const AnotherComponent: StepComponent = vi.fn(() => null);

describe('ComponentRegistry', () => {
  it('register stores a component', () => {
    const registry = new ComponentRegistry();
    registry.register('info', MockComponent);
    expect(registry.get('info')).toBe(MockComponent);
  });

  it('get returns the registered component', () => {
    const registry = new ComponentRegistry();
    registry.register('form', MockComponent);
    expect(registry.get('form')).toBe(MockComponent);
  });

  it('has returns true for a registered type', () => {
    const registry = new ComponentRegistry();
    registry.register('form', MockComponent);
    expect(registry.has('form')).toBe(true);
  });

  it('has returns false for an unregistered type', () => {
    const registry = new ComponentRegistry();
    expect(registry.has('unknown')).toBe(false);
  });

  it('duplicate register overwrites the previous component', () => {
    const registry = new ComponentRegistry();
    registry.register('info', MockComponent);
    registry.register('info', AnotherComponent);
    expect(registry.get('info')).toBe(AnotherComponent);
  });

  it('unregister returns true and removes the component', () => {
    const registry = new ComponentRegistry();
    registry.register('info', MockComponent);
    expect(registry.unregister('info')).toBe(true);
    expect(registry.has('info')).toBe(false);
    expect(registry.get('info')).toBeUndefined();
  });

  it('unregister returns false for a nonexistent type', () => {
    const registry = new ComponentRegistry();
    expect(registry.unregister('nope')).toBe(false);
  });

  it('get returns undefined after unregister', () => {
    const registry = new ComponentRegistry();
    registry.register('info', MockComponent);
    registry.unregister('info');
    expect(registry.get('info')).toBeUndefined();
  });

  it('list returns registered keys in insertion order', () => {
    const registry = new ComponentRegistry();
    registry.register('info', MockComponent);
    registry.register('form', MockComponent);
    registry.register('approval', MockComponent);
    expect(registry.list()).toEqual(['info', 'form', 'approval']);
  });

  it('list reflects unregistrations', () => {
    const registry = new ComponentRegistry();
    registry.register('info', MockComponent);
    registry.register('form', MockComponent);
    registry.unregister('info');
    expect(registry.list()).toEqual(['form']);
  });
});
