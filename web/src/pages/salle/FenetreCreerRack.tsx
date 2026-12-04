// Fenêtre « Créer un rack » : son code, ses dimensions, et l'aperçu des emplacements créés.
import {
  codeEmplacement,
  EMPLACEMENTS_PAR_NIVEAU_MAXIMUM,
  NIVEAUX_MAXIMUM,
} from '@ged/commun/regles';
import { useState, type SubmitEvent } from 'react';
import { creerRack } from '@/api/salle';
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

// L'aperçu ne s'affiche que pour des dimensions que l'API acceptera.
function apercu(code: string, niveaux: number, emplacements: number): string | null {
  const valide =
    code.trim() !== '' &&
    Number.isInteger(niveaux) &&
    Number.isInteger(emplacements) &&
    niveaux >= 1 &&
    niveaux <= NIVEAUX_MAXIMUM &&
    emplacements >= 1 &&
    emplacements <= EMPLACEMENTS_PAR_NIVEAU_MAXIMUM;
  if (!valide) return null;
  const rack = code.trim().toUpperCase();
  return `${codeEmplacement(rack, 1, 1)} … ${codeEmplacement(rack, niveaux, emplacements)}, ${String(niveaux * emplacements)} emplacements`;
}

export function FenetreCreerRack({
  fermer,
  reussir,
}: {
  fermer: () => void;
  reussir: (message: string) => void;
}) {
  const [code, setCode] = useState('');
  const [niveaux, setNiveaux] = useState('4');
  const [emplacements, setEmplacements] = useState('6');
  const envoi = useEnvoi();
  const texteApercu = apercu(code, Number(niveaux), Number(emplacements));

  async function creer(evenement: SubmitEvent) {
    evenement.preventDefault();
    const resultat = await envoi.envoyer(() =>
      creerRack({ code, nbNiveaux: Number(niveaux), emplacementsParNiveau: Number(emplacements) }),
    );
    if (resultat.reussi) reussir(`Rack ${code.trim().toUpperCase()} créé.`);
  }

  return (
    <DialogOuvert fermer={fermer}>
      <DialogContent>
        <DialogTitle>Créer un rack</DialogTitle>
        <DialogDescription>
          Ses emplacements sont créés avec lui, et ses dimensions ne changent plus.
        </DialogDescription>
        <ErreursGenerales erreurs={envoi.erreursGenerales} />
        <form
          onSubmit={(evenement) => void creer(evenement)}
          noValidate
          className="flex flex-col gap-md"
        >
          <Champ
            nom="code"
            libelle="Code du rack"
            type="text"
            autoComplete="off"
            placeholder="Ex. R2"
            valeur={code}
            onChange={setCode}
            erreur={envoi.erreurDuChamp('code')}
          />
          <Champ
            nom="nbNiveaux"
            libelle="Nombre de niveaux"
            type="number"
            autoComplete="off"
            aide={`De 1 à ${String(NIVEAUX_MAXIMUM)}.`}
            valeur={niveaux}
            onChange={setNiveaux}
            erreur={envoi.erreurDuChamp('nbNiveaux')}
          />
          <Champ
            nom="emplacementsParNiveau"
            libelle="Emplacements par niveau"
            type="number"
            autoComplete="off"
            aide={`De 1 à ${String(EMPLACEMENTS_PAR_NIVEAU_MAXIMUM)}.`}
            valeur={emplacements}
            onChange={setEmplacements}
            erreur={envoi.erreurDuChamp('emplacementsParNiveau')}
          />
          {texteApercu !== null && (
            <p className="text-body-md text-on-surface-variant tabular-nums" aria-live="polite">
              {texteApercu}
            </p>
          )}
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="contour">Annuler</Button>
            </DialogClose>
            <BoutonPrincipal
              libelle="Créer le rack"
              libelleEnCours="Création…"
              enCours={envoi.enCours}
            />
          </DialogFooter>
        </form>
      </DialogContent>
    </DialogOuvert>
  );
}
