// Seule source des rôles et des statuts d'un compte ; la base répète ces listes, un test les compare.
import { ErreurMetier } from './erreurs.js';

export const ROLES = ['DEMANDEUR', 'ARCHIVISTE', 'RESPONSABLE', 'ADMIN'] as const;
export type Role = (typeof ROLES)[number];

export const STATUTS_COMPTE = ['EN_ATTENTE', 'ACTIF', 'DESACTIVE'] as const;
export type StatutCompte = (typeof STATUTS_COMPTE)[number];

// Lue aussi par l'écran, par commun/, pour cocher la règle pendant la saisie.
export const LONGUEUR_MINIMALE_MOT_DE_PASSE = 12;

// Appelée seulement après un mot de passe juste : dire pourquoi l'accès est refusé ne révèle rien.
export function refuserSiConnexionImpossible(statut: StatutCompte): void {
  if (statut === 'EN_ATTENTE') {
    throw new ErreurMetier(
      'INTERDIT',
      '403',
      'Votre compte attend son activation par un administrateur.',
    );
  }
  if (statut === 'DESACTIVE') {
    throw new ErreurMetier('INTERDIT', '403', 'Votre compte est désactivé.');
  }
}
