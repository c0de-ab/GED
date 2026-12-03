// Erreur levée quand une règle métier refuse une action ; les routes la traduisent en code HTTP.

// La nature dit quel genre de refus ; routes/erreurs.ts en déduit le code HTTP.
export type NatureErreur = 'NON_CONNECTE' | 'INTERDIT' | 'INTROUVABLE' | 'CONFLIT' | 'INVALIDE';

export class ErreurMetier extends Error {
  constructor(
    readonly nature: NatureErreur,
    // Numéro de la règle (R1 à R10), ou code technique quand aucune règle n'est en cause.
    readonly code: string,
    message: string,
    readonly champ?: string,
  ) {
    super(message);
  }
}
