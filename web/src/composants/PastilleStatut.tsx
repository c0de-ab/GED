// Pastille du statut d'un compte : un mot court, une couleur d'état.
import type { StatutCompte } from '@ged/commun';
import { LIBELLES_STATUTS } from '@/libelles';

const COULEURS: Record<StatutCompte, string> = {
  EN_ATTENTE: 'bg-warning-container text-on-warning-container',
  ACTIF: 'bg-success-container text-on-success-container',
  DESACTIVE: 'bg-neutral-container text-on-neutral-container',
};

export function PastilleStatut({ statut }: { statut: StatutCompte }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-sm py-xs text-label-sm ${COULEURS[statut]}`}
    >
      {LIBELLES_STATUTS[statut]}
    </span>
  );
}
