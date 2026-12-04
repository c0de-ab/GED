// Carte de l'accueil : la tâche qui attend un rôle, en une phrase, et le bouton pour s'y mettre.
import { Link } from 'react-router';
import { variantesBouton } from '@/composants/ui/button';

export function CarteTache({
  texte,
  lien,
  urgente,
}: {
  texte: string;
  lien: { vers: string; libelle: string };
  // Quelque chose attend : le bouton est plein. Rien n'attend : il reste discret.
  urgente: boolean;
}) {
  return (
    <section className="flex flex-wrap items-center justify-between gap-md rounded-lg border border-outline-subtle bg-surface p-lg shadow-sm">
      <p className="text-title-md text-navy">{texte}</p>
      <Link
        to={lien.vers}
        className={variantesBouton({ variant: urgente ? 'principal' : 'contour' })}
      >
        {lien.libelle}
      </Link>
    </section>
  );
}
