// Accueil : la personne connectée et ses rôles, puis la tâche principale de chaque rôle.
import { Link } from 'react-router';
import { lireComptes } from '@/api/utilisateurs';
import { variantesBouton } from '@/composants/ui/button';
import { useChargement } from '@/hooks/useChargement';
import { useTitre } from '@/hooks/useTitre';
import { listeDesRoles } from '@/libelles';
import { useUtilisateurConnecte } from '@/session/Session';

export function Accueil() {
  const { nom, roles } = useUtilisateurConnecte();
  useTitre('Accueil');
  return (
    <div className="flex max-w-[960px] flex-col gap-lg">
      <div className="flex flex-col gap-xs">
        <h1 className="text-headline-lg text-navy">Bonjour, {nom}</h1>
        <p className="text-body-lg text-on-surface-variant">Vos rôles : {listeDesRoles(roles)}.</p>
      </div>
      {roles.includes('ADMIN') && <ComptesEnAttente />}
    </div>
  );
}

// Seul le total compte : une ligne suffit à le connaître.
const lireComptesEnAttente = () => lireComptes(1, { statut: 'EN_ATTENTE', limite: 1 });

function ComptesEnAttente() {
  const { donnees } = useChargement(lireComptesEnAttente);
  if (donnees === undefined) return null;
  const { total } = donnees;
  return (
    <section className="flex flex-wrap items-center justify-between gap-md rounded-lg border border-outline-subtle bg-surface p-lg shadow-sm">
      <p className="text-title-md text-navy">
        {total === 0
          ? 'Aucun compte en attente d’activation.'
          : `${String(total)} compte${total > 1 ? 's' : ''} en attente d’activation.`}
      </p>
      <Link
        to="/comptes"
        className={variantesBouton({ variant: total === 0 ? 'contour' : 'principal' })}
      >
        {total === 0 ? 'Gérer les comptes' : 'Voir les comptes à activer'}
      </Link>
    </section>
  );
}
