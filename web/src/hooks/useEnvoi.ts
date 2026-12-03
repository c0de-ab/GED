// Envoi d'un formulaire : état « en cours », et erreurs de l'API rangées par champ.
import type { ErreurApi } from '@ged/commun';
import { useState } from 'react';
import { ErreurAppel } from '../api/client';

export interface Envoi {
  enCours: boolean;
  // Statut HTTP de l'échec, pour choisir le ton du bandeau ; null sans échec.
  statut: number | null;
  erreurDuChamp: (champ: string) => string | undefined;
  erreursGenerales: ErreurApi[];
  envoyer: (action: () => Promise<void>) => Promise<boolean>;
  signaler: (champ: string, message: string) => void;
}

export function useEnvoi(): Envoi {
  const [enCours, setEnCours] = useState(false);
  const [echec, setEchec] = useState<ErreurAppel | null>(null);

  // Renvoie vrai si l'action a réussi, pour que la page enchaîne (message, redirection).
  async function envoyer(action: () => Promise<void>): Promise<boolean> {
    setEnCours(true);
    setEchec(null);
    try {
      await action();
      return true;
    } catch (erreur) {
      if (!(erreur instanceof ErreurAppel)) throw erreur;
      setEchec(erreur);
      return false;
    } finally {
      setEnCours(false);
    }
  }

  // Une erreur trouvée par l'écran lui-même, avant tout envoi.
  function signaler(champ: string, message: string) {
    setEchec(new ErreurAppel(400, [{ code: '400', champ, message }]));
  }

  return {
    enCours,
    statut: echec?.statut ?? null,
    erreurDuChamp: (champ) => echec?.erreurs.find((erreur) => erreur.champ === champ)?.message,
    erreursGenerales: echec?.erreurs.filter((erreur) => erreur.champ === undefined) ?? [],
    envoyer,
    signaler,
  };
}
