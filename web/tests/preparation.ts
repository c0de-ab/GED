// Entre deux tests : la page affichée et le faux serveur sont remis à zéro.
import { cleanup, configure } from '@testing-library/react';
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

// Les attentes (findBy…) patientent jusqu'à 3 s au lieu de 1 : sur une machine chargée, ou
// pendant la mesure de couverture, un affichage peut dépasser la seconde sans être en faute.
configure({ asyncUtilTimeout: 3000 });

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});
