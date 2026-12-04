// Le bouton qui envoie un formulaire : affiche « en cours » pendant l'envoi.
import { Button } from '@/composants/ui/button';

export function BoutonPrincipal({
  libelle,
  libelleEnCours,
  enCours,
  pleineLargeur = false,
}: {
  libelle: string;
  libelleEnCours: string;
  enCours: boolean;
  pleineLargeur?: boolean;
}) {
  return (
    <Button type="submit" disabled={enCours} className={pleineLargeur ? 'w-full' : ''}>
      {enCours ? libelleEnCours : libelle}
    </Button>
  );
}
