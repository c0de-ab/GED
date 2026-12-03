// Erreur levée quand une règle métier refuse une action ; les routes la traduisent en code HTTP.

// La nature dit quel genre de refus ; les routes en déduisent le code HTTP (400, 403, 404, 409).
export type NatureErreur = 'INVALIDE' | 'INTERDIT' | 'INTROUVABLE' | 'CONFLIT';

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
