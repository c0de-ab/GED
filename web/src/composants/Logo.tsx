// Nom de l'application avec son icône, en tête de toutes les pages.
import { Archive } from 'lucide-react';

export function Logo() {
  return (
    <span className="flex items-center gap-sm">
      <Archive size={20} aria-hidden="true" className="text-accent" />
      <span className="text-title-md text-on-navy">GED des archives</span>
    </span>
  );
}
