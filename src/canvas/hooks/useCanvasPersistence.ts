import { useCallback, useEffect, useRef, useState } from 'react';
import type { CanvasState } from '../types';

const DEBOUNCE_MS = 300;

function getStorageKey(schemaId: string): string {
  return `canvas-state:${schemaId}`;
}

export interface UseCanvasPersistenceResult {
  readonly wasRestored: boolean;
  readonly save: (state: CanvasState) => void;
  readonly clear: () => void;
  readonly loadSaved: (schemaId: string) => CanvasState | null;
}

export function useCanvasPersistence(schemaId: string): UseCanvasPersistenceResult {
  const [wasRestored] = useState<boolean>(() => {
    try {
      return localStorage.getItem(getStorageKey(schemaId)) !== null;
    } catch {
      return false;
    }
  });

  const debounceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const save = useCallback((state: CanvasState): void => {
    if (debounceTimer.current !== null) clearTimeout(debounceTimer.current);
    debounceTimer.current = setTimeout(() => {
      try {
        localStorage.setItem(getStorageKey(state.schemaId), JSON.stringify(state));
      } catch {
        // localStorage quota exceeded or unavailable — fail silently
      }
    }, DEBOUNCE_MS);
  }, []);

  const clear = useCallback((): void => {
    if (debounceTimer.current !== null) clearTimeout(debounceTimer.current);
    try {
      localStorage.removeItem(getStorageKey(schemaId));
    } catch {
      // ignore
    }
  }, [schemaId]);

  const loadSaved = useCallback((id: string): CanvasState | null => {
    try {
      const raw = localStorage.getItem(getStorageKey(id));
      if (!raw) return null;
      return JSON.parse(raw) as CanvasState;
    } catch {
      return null;
    }
  }, []);

  // Cleanup debounce timer on unmount
  useEffect(() => {
    return () => {
      if (debounceTimer.current !== null) clearTimeout(debounceTimer.current);
    };
  }, []);

  return { wasRestored, save, clear, loadSaved };
}
