import { ComponentRegistry } from './ComponentRegistry';
import { InfoStep } from '@components/step-types/InfoStep';
import { FormStep } from '@components/step-types/FormStep';
import { ConfirmationStep } from '@components/step-types/ConfirmationStep';
import { ApprovalStep } from '@components/step-types/ApprovalStep';
import { FallbackStep } from '@components/FallbackStep';
import type { IComponentRegistry } from '../types';

/**
 * Creates a ComponentRegistry pre-populated with all built-in step types.
 */
export function createDefaultRegistry(): IComponentRegistry {
  const registry = new ComponentRegistry();
  registry.register('info', InfoStep);
  registry.register('form', FormStep);
  registry.register('confirmation', ConfirmationStep);
  registry.register('approval', ApprovalStep);
  registry.register('fallback', FallbackStep);
  return registry;
}
