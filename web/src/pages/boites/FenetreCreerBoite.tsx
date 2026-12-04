// Fenêtre « Créer une boîte » : référence, libellé, et emplacement si elle est déjà rangée.
import { useState, type SubmitEvent } from 'react';
import { creerBoite } from '@/api/salle';
import { BoutonPrincipal } from '@/composants/BoutonPrincipal';
import { Champ } from '@/composants/Champ';
import { ErreursGenerales } from '@/composants/ErreursGenerales';
import { Button } from '@/composants/ui/button';
import {
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogOuvert,
  DialogTitle,
} from '@/composants/ui/dialog';
import { useEnvoi } from '@/hooks/useEnvoi';
import { ChoixEmplacement, type Choix } from './ChoixEmplacement';
import { emplacementValide } from './emplacementValide';

export function FenetreCreerBoite({
  fermer,
  reussir,
}: {
  fermer: () => void;
  reussir: (message: string) => void;
}) {
  const [code, setCode] = useState('');
  const [intitule, setIntitule] = useState('');
  const [emplacementId, setEmplacementId] = useState<Choix>(null);
  const envoi = useEnvoi();

  async function creer(evenement: SubmitEvent) {
    evenement.preventDefault();
    if (!emplacementValide(emplacementId, envoi)) return;
    const resultat = await envoi.envoyer(() => creerBoite({ code, intitule, emplacementId }));
    if (resultat.reussi) reussir(`Boîte ${code.trim().toUpperCase()} créée.`);
  }

  return (
    <DialogOuvert fermer={fermer}>
      <DialogContent>
        <DialogTitle>Créer une boîte</DialogTitle>
        <DialogDescription>
          Reprenez la référence écrite sur la boîte, si elle en a une.
        </DialogDescription>
        <ErreursGenerales erreurs={envoi.erreursGenerales} />
        <form
          onSubmit={(evenement) => void creer(evenement)}
          noValidate
          className="flex flex-col gap-md"
        >
          <Champ
            nom="code"
            libelle="Référence"
            type="text"
            autoComplete="off"
            placeholder="Ex. B-0042"
            valeur={code}
            onChange={setCode}
            erreur={envoi.erreurDuChamp('code')}
          />
          <Champ
            nom="intitule"
            libelle="Libellé"
            type="text"
            autoComplete="off"
            placeholder="Ex. Contrats clients 2026"
            valeur={intitule}
            onChange={setIntitule}
            erreur={envoi.erreurDuChamp('intitule')}
          />
          <ChoixEmplacement
            emplacementId={emplacementId}
            choisir={setEmplacementId}
            libelleSansRack="Aucun : à ranger plus tard"
            erreur={envoi.erreurDuChamp('emplacementId')}
          />
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="contour">Annuler</Button>
            </DialogClose>
            <BoutonPrincipal
              libelle="Créer la boîte"
              libelleEnCours="Création…"
              enCours={envoi.enCours}
            />
          </DialogFooter>
        </form>
      </DialogContent>
    </DialogOuvert>
  );
}
