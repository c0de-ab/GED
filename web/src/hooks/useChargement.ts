// Le seul hook qui charge des données : chaque page lit par lui, avec les mêmes trois états.
import { useEffect, useState } from 'react';

export type EtatChargement = 'chargement' | 'pret' | 'erreur';

export interface Chargement<T> {
  etat: EtatChargement;
  // Gardées pendant une relecture : l'écran ne clignote pas.
  donnees: T | undefined;
  erreur: unknown;
  recharger: () => void;
}

interface Etat<T> {
  etat: EtatChargement;
  donnees: T | undefined;
  erreur: unknown;
}

// charger doit rester la même fonction d'un rendu à l'autre : définie hors du composant, ou
// par useCallback quand elle dépend d'un paramètre (la page lue, par exemple).
export function useChargement<T>(charger: () => Promise<T>): Chargement<T> {
  const [etat, setEtat] = useState<Etat<T>>({
    etat: 'chargement',
    donnees: undefined,
    erreur: undefined,
  });
  // Chaque relecture incrémente ce numéro, ce qui relance l'effet.
  const [lecture, setLecture] = useState(0);

  useEffect(() => {
    let actif = true;
    charger().then(
      (donnees) => {
        if (actif) setEtat({ etat: 'pret', donnees, erreur: undefined });
      },
      (erreur: unknown) => {
        if (actif) setEtat((avant) => ({ etat: 'erreur', donnees: avant.donnees, erreur }));
      },
    );
    // Une réponse arrivée après le départ de la page est ignorée.
    return () => {
      actif = false;
    };
  }, [charger, lecture]);

  function recharger() {
    setEtat((avant) => ({ ...avant, etat: 'chargement' }));
    setLecture((numero) => numero + 1);
  }

  return { ...etat, recharger };
}
