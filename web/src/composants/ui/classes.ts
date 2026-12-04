// Assemble des classes Tailwind : clsx retire les valeurs vides, tailwind-merge garde la
// dernière quand deux classes se contredisent (p-sm puis p-md donne p-md).
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...classes: ClassValue[]): string {
  return twMerge(clsx(classes));
}
