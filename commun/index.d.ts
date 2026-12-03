// Types des réponses de l'API, lus par api/ et par web/ : une réponse qui change casse la
// compilation des deux côtés. Fichier de déclarations seulement, aucun code ne s'exécute.
// Les valeurs de règles partagées sont dans regles.ts.

// Les rôles restent définis une seule fois, dans le domaine de l'API.
export type { Role } from '../api/src/domaine/comptes.js';
import type { Role } from '../api/src/domaine/comptes.js';

// Une erreur au format unique de l'API : { erreurs: [{ code, champ, message }] }.
export interface ErreurApi {
  // Numéro de la règle (R1 à R10), ou code HTTP quand aucune règle n'est en cause.
  code: string;
  champ?: string;
  message: string;
}

export interface ReponseErreurs {
  erreurs: ErreurApi[];
}

// Réponse de POST /api/auth/connexion et de GET /api/auth/moi.
export interface UtilisateurConnecte {
  id: number;
  nom: string;
  email: string;
  roles: Role[];
}
