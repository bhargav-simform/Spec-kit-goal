import { createContext } from 'react';
import type { WorkflowContextValue } from '../types';

export const WorkflowReactContext = createContext<WorkflowContextValue | null>(null);
