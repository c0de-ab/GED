// Accueil : la personne connectée et ses rôles. Chaque étape y ajoutera la tâche principale du rôle.
import type { Role } from '@ged/commun';
import { useUtilisateurConnecte } from '../session/Session';

const LIBELLES_ROLES: Record<Role, string> = {
  DEMANDEUR: 'Demandeur',
  ARCHIVISTE: 'Archiviste',
  RESPONSABLE: 'Responsable',
  ADMIN: 'Administrateur',
};

export function Accueil() {
  const { nom, roles } = useUtilisateurConnecte();
  return (
    <div className="mx-auto flex max-w-[960px] flex-col gap-xs">
      <h1 className="text-headline-lg text-navy">Bonjour, {nom}</h1>
      <p className="text-body-lg text-on-surface-variant">
        Vos rôles : {roles.map((role) => LIBELLES_ROLES[role]).join(', ')}.
      </p>
    </div>
  );
}
