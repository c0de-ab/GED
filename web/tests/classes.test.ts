// L'assemblage des classes garde ensemble une taille de texte du thème et une couleur.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { cn, TAILLES_DE_TEXTE } from '../src/composants/ui/classes';

describe('cn', () => {
  it('garde la couleur et la taille du texte, qui ne se contredisent pas', () => {
    expect(cn('text-on-primary', 'text-label-lg')).toBe('text-on-primary text-label-lg');
  });

  it('garde la dernière de deux tailles du thème', () => {
    expect(cn('text-body-md', 'text-label-lg')).toBe('text-label-lg');
  });
});

describe('TAILLES_DE_TEXTE', () => {
  it('reprend exactement les tailles de texte du thème', () => {
    // Chemin depuis web/, d'où vitest est lancé : sous jsdom, import.meta.url n'est pas un fichier.
    const theme = readFileSync('src/styles.css', 'utf8');
    // Les lignes « --text-label-lg: 14px » ; un double tiret (--line-height…) n'est pas une taille.
    const tailles = [...theme.matchAll(/--text-([a-z0-9]+(?:-[a-z0-9]+)*):/g)].map(
      (trouve) => trouve[1],
    );
    expect(tailles).toEqual(TAILLES_DE_TEXTE);
  });
});
