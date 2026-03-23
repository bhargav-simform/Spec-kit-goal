import type { IComponentRegistry, StepComponent, StepTypeIdentifier } from '../types';

export class ComponentRegistry implements IComponentRegistry {
  private readonly _map = new Map<StepTypeIdentifier, StepComponent>();

  register(type: StepTypeIdentifier, component: StepComponent): void {
    this._map.set(type, component);
  }

  get(type: StepTypeIdentifier): StepComponent | undefined {
    return this._map.get(type);
  }

  has(type: StepTypeIdentifier): boolean {
    return this._map.has(type);
  }

  unregister(type: StepTypeIdentifier): boolean {
    return this._map.delete(type);
  }

  list(): StepTypeIdentifier[] {
    return Array.from(this._map.keys());
  }
}
