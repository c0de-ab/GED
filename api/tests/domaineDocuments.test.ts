// Un PDF se reconnaît à ses premiers octets, quel que soit son nom.
import { describe, expect, it } from 'vitest';
import { estUnPdf } from '../src/domaine/documents.js';

describe('estUnPdf', () => {
  it('reconnaît un PDF à sa signature', () => {
    expect(estUnPdf(Buffer.from('%PDF-1.7\n…'))).toBe(true);
  });

  it('refuse un autre fichier, même court ou vide', () => {
    expect(estUnPdf(Buffer.from('<html>faux.pdf</html>'))).toBe(false);
    expect(estUnPdf(Buffer.from('%PD'))).toBe(false);
    expect(estUnPdf(new Uint8Array())).toBe(false);
  });
});
