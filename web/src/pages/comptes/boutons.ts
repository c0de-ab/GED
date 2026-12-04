// Le bouton de chaque action d'un compte : libellé et style. Un Record complet : une action
// ajoutée au domaine ne compile pas tant qu'elle n'a pas son bouton.
import type { ActionCompte, CompteAdministre } from '@ged/commun';

export const BOUTONS: Record<
  ActionCompte,
  { libelle: (compte: CompteAdministre) => string; variante: 'principal' | 'contour' | 'danger' }
> = {
  ACTIVER: {
    libelle: (compte) => (compte.statut === 'DESACTIVE' ? 'Réactiver' : 'Activer'),
    variante: 'principal',
  },
  CHANGER_ROLES: { libelle: () => 'Modifier les rôles', variante: 'contour' },
  REINITIALISER_MOT_DE_PASSE: {
    libelle: () => 'Réinitialiser le mot de passe',
    variante: 'contour',
  },
  // En dernier, et en rouge : l'action qui retire l'accès.
  DESACTIVER: { libelle: () => 'Désactiver', variante: 'danger' },
};

// L'ordre d'affichage suit celui de BOUTONS ; l'API décide lesquels apparaissent.
export function boutonsDuCompte(compte: CompteAdministre): ActionCompte[] {
  return (Object.keys(BOUTONS) as ActionCompte[]).filter((action) =>
    compte.actions.includes(action),
  );
}
