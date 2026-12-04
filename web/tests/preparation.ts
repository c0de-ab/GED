// Entre deux tests : la page affichée et le faux serveur sont remis à zéro.
import { cleanup } from '@testing-library/react';
import { afterEach, vi } from 'vitest';

// jsdom ne fournit pas ResizeObserver, que les cases à cocher de Radix utilisent pour se
// mesurer ; les navigateurs l'ont tous. Un remplaçant qui n'observe rien suffit aux tests.
globalThis.ResizeObserver = class {
  observe() {
    return undefined;
  }
  unobserve() {
    return undefined;
  }
  disconnect() {
    return undefined;
  }
};

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});
