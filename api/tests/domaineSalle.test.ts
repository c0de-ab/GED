// Le code d'un emplacement se déduit du rack, du niveau et du numéro.
import { describe, expect, it } from 'vitest';
import { codeEmplacement } from '../src/domaine/salle.js';

describe('codeEmplacement', () => {
  it('assemble rack, niveau et emplacement', () => {
    expect(codeEmplacement('R2', 3, 5)).toBe('R2-N3-E5');
    expect(codeEmplacement('R10', 1, 12)).toBe('R10-N1-E12');
  });
});
