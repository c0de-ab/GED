// Confirmation avant une action aux conséquences importantes : désactiver, réinitialiser.
import type { CompteAdministre } from '@ged/commun';
import { modifierCompte } from '@/api/utilisateurs';
import { Bandeau } from '@/composants/Bandeau';
import { Button } from '@/composants/ui/button';
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogTitle,
} from '@/composants/ui/alert-dialog';
import { useEnvoi } from '@/hooks/useEnvoi';

type ActionConfirmee = 'DESACTIVER' | 'REINITIALISER_MOT_DE_PASSE';

const TEXTES: Record<ActionConfirmee, { titre: string; consequence: string; bouton: string }> = {
  DESACTIVER: {
    titre: 'Désactiver le compte de',
    consequence: "Il sera déconnecté immédiatement et ne pourra plus accéder à l'application.",
    bouton: 'Désactiver le compte',
  },
  REINITIALISER_MOT_DE_PASSE: {
    titre: 'Réinitialiser le mot de passe de',
    consequence:
      'Il sera déconnecté immédiatement. Un mot de passe provisoire vous sera affiché une seule fois.',
    bouton: 'Réinitialiser le mot de passe',
  },
};

export function ConfirmationCompte({
  compte,
  action,
  fermer,
  desactive,
  reinitialise,
}: {
  compte: CompteAdministre;
  action: ActionConfirmee;
  fermer: () => void;
  desactive: () => void;
  reinitialise: (motDePasseProvisoire: string) => void;
}) {
  const envoi = useEnvoi();
  const { titre, consequence, bouton } = TEXTES[action];

  async function confirmer() {
    // Un objet plutôt qu'une variable : la réponse est rangée dans l'action, lue après.
    const reponse: { motDePasse: string | null } = { motDePasse: null };
    const reussi = await envoi.envoyer(async () => {
      reponse.motDePasse =
        (await modifierCompte(compte.id, { action }))?.motDePasseProvisoire ?? null;
    });
    if (!reussi) return;
    if (reponse.motDePasse === null) desactive();
    else reinitialise(reponse.motDePasse);
  }

  return (
    <AlertDialog
      open
      onOpenChange={(ouverte) => {
        if (!ouverte) fermer();
      }}
    >
      <AlertDialogContent>
        <AlertDialogTitle>
          {titre} {compte.nom} ?
        </AlertDialogTitle>
        <AlertDialogDescription>{consequence}</AlertDialogDescription>
        {envoi.erreursGenerales.map((erreur) => (
          <Bandeau key={erreur.message} ton="erreur">
            {erreur.message}
          </Bandeau>
        ))}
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
    </AlertDialog>
  );
}
