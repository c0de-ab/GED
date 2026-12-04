// Lien « Retour » en haut d'une page : une flèche et la page où il ramène.
import { ArrowLeft } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router';

export function LienRetour({ vers, children }: { vers: string; children: ReactNode }) {
  return (
    <Link
      to={vers}
      className="inline-flex items-center gap-xs self-start text-label-md text-primary hover:underline"
    >
      <ArrowLeft size={18} aria-hidden="true" />
      {children}
    </Link>
  );
}
