// Confirmation avant une action aux conséquences importantes : désactiver, réinitialiser.
import type { ActionSansRoles, CompteAdministre } from '@ged/commun';
import { modifierCompte } from '@/api/utilisateurs';
import { ErreursGenerales } from '@/composants/ErreursGenerales';
import { Button } from '@/composants/ui/button';
import {
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogOuvert,
  AlertDialogTitle,
} from '@/composants/ui/alert-dialog';
import { useEnvoi } from '@/hooks/useEnvoi';

// Un Record complet : une action ajoutée au domaine ne compile pas tant qu'elle n'a pas ses textes.
const TEXTES: Record<
  ActionSansRoles,
  { titre: string; consequence: string; bouton: string; reussite: string }
> = {
  DESACTIVER: {
    titre: 'Désactiver le compte de',
    consequence: "Il sera déconnecté immédiatement et ne pourra plus accéder à l'application.",
    bouton: 'Désactiver le compte',
    reussite: 'Compte désactivé.',
  },
  REINITIALISER_MOT_DE_PASSE: {
    titre: 'Réinitialiser le mot de passe de',
    consequence:
      'Il sera déconnecté immédiatement. Un mot de passe provisoire vous sera affiché une seule fois.',
    bouton: 'Réinitialiser le mot de passe',
    reussite: 'Mot de passe réinitialisé.',
  },
};

export function ConfirmationCompte({
  compte,
  action,
  fermer,
  reussir,
  relireListe,
}: {
  compte: CompteAdministre;
  action: ActionSansRoles;
  fermer: () => void;
  // Le mot de passe provisoire d'une réinitialisation, null pour les autres actions.
  reussir: (message: string, motDePasseProvisoire: string | null) => void;
  relireListe: () => void;
}) {
  const envoi = useEnvoi();
  const { titre, consequence, bouton, reussite } = TEXTES[action];

  async function confirmer() {
    const resultat = await envoi.envoyer(() => modifierCompte(compte.id, { action }));
    if (resultat.reussi) reussir(reussite, resultat.valeur?.motDePasseProvisoire ?? null);
    // 409 : quelqu'un a changé ce compte entre-temps ; la liste relue montre son état réel.
    else if (resultat.statut === 409) relireListe();
  }

  return (
    <AlertDialogOuvert fermer={fermer}>
      <AlertDialogContent>
        <AlertDialogTitle>
          {titre} {compte.nom} ?
        </AlertDialogTitle>
        <AlertDialogDescription>{consequence}</AlertDialogDescription>
        <ErreursGenerales erreurs={envoi.erreursGenerales} />
        <AlertDialogFooter>
          <AlertDialogCancel asChild>
            <Button variant="contour">Annuler</Button>
          </AlertDialogCancel>
          <Button
            variant={action === 'DESACTIVER' ? 'destructif' : 'principal'}
            disabled={envoi.enCours}
            onClick={() => void confirmer()}
          >
            {envoi.enCours ? 'Envoi en cours…' : bouton}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialogOuvert>
  );
}
