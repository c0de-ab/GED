// Fenêtre « Ranger » ou « Déplacer » : choisir un emplacement libre, ou retirer la boîte du sien.
import type { Boite } from '@ged/commun';
import { useState, type SubmitEvent } from 'react';
import { deplacerBoite } from '@/api/salle';
import { BoutonPrincipal } from '@/composants/BoutonPrincipal';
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

export function FenetreRanger({
  boite,
  fermer,
  reussir,
  relireListe,
}: {
  boite: Boite;
  fermer: () => void;
  reussir: (message: string) => void;
  relireListe: () => void;
}) {
  const [emplacementId, setEmplacementId] = useState<Choix>(undefined);
  // Change après un refus R1 : le choix est remis à zéro et relit les emplacements libres.
  const [lecture, setLecture] = useState(0);
  const envoi = useEnvoi();
  const rangee = boite.emplacement !== null;

  async function ranger(evenement: SubmitEvent) {
    evenement.preventDefault();
    if (!emplacementValide(emplacementId, envoi)) return;
    // Une boîte pas encore rangée ne peut pas être « retirée » : il lui faut un emplacement.
    if (!rangee && emplacementId === null) {
      envoi.signaler('emplacementId', 'Choisissez un emplacement libre.');
      return;
    }
    const resultat = await envoi.envoyer(() => deplacerBoite(boite.id, emplacementId));
    if (resultat.reussi) {
      reussir(
        emplacementId === null
          ? `Boîte ${boite.code} retirée de son emplacement.`
          : `Boîte ${boite.code} rangée.`,
      );
    } else if (resultat.statut === 409) {
      // R1 : un autre archiviste vient de prendre cet emplacement.
      setEmplacementId(undefined);
      setLecture(lecture + 1);
      relireListe();
    }
  }

  return (
    <DialogOuvert fermer={fermer}>
      <DialogContent>
        <DialogTitle>
          {rangee ? 'Déplacer' : 'Ranger'} la boîte {boite.code}
        </DialogTitle>
        <DialogDescription>
          {rangee
            ? `Elle est aujourd'hui en ${boite.emplacement?.code ?? ''}.`
            : 'Elle n’a pas encore d’emplacement.'}
        </DialogDescription>
        <ErreursGenerales erreurs={envoi.erreursGenerales} />
        <form
          onSubmit={(evenement) => void ranger(evenement)}
          noValidate
          className="flex flex-col gap-md"
        >
          <ChoixEmplacement
            key={lecture}
            emplacementId={emplacementId}
            choisir={setEmplacementId}
            libelleSansRack={
              rangee ? 'Aucun : retirer la boîte de son emplacement' : 'Choisissez un rack'
            }
            erreur={envoi.erreurDuChamp('emplacementId')}
          />
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="contour">Annuler</Button>
            </DialogClose>
            <BoutonPrincipal
              libelle={rangee ? 'Déplacer' : 'Ranger'}
              libelleEnCours="Envoi…"
              enCours={envoi.enCours}
            />
          </DialogFooter>
        </form>
      </DialogContent>
    </DialogOuvert>
  );
}
