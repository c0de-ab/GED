// Assemble des classes Tailwind : clsx retire les valeurs vides, tailwind-merge garde la
// dernière quand deux classes se contredisent (p-sm puis p-md donne p-md).
import { clsx, type ClassValue } from 'clsx';
import { extendTailwindMerge } from 'tailwind-merge';

// Les tailles de texte du thème (styles.css) ; un test vérifie que les deux listes sont égales.
export const TAILLES_DE_TEXTE = [
  'headline-lg',
  'headline-md',
  'title-md',
  'body-lg',
  'body-md',
  'label-lg',
  'label-md',
  'label-sm',
];

// tailwind-merge ne connaît pas nos tailles de texte : sans cette liste, il prend text-label-lg
// pour une couleur et efface text-on-primary, et le texte d'un bouton n'est plus blanc.
const fusionner = extendTailwindMerge({
  extend: {
    classGroups: {
      'font-size': [{ text: TAILLES_DE_TEXTE }],
    },
  },
});

export function cn(...classes: ClassValue[]): string {
  return fusionner(clsx(classes));
}
