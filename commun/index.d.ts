// Types des réponses de l'API, lus par api/ et par web/ : une réponse qui change casse la
// compilation des deux côtés. Fichier de déclarations seulement, aucun code ne s'exécute.
// Les valeurs de règles partagées sont dans regles.ts.

// Rôles, statuts et actions restent définis une seule fois, dans le domaine de l'API.
export type {
  ActionAvecRoles,
  ActionCompte,
  ActionSansRoles,
  Role,
  StatutCompte,
} from '../api/src/domaine/comptes.js';
import type {
  ActionAvecRoles,
  ActionCompte,
  ActionSansRoles,
  Role,
  StatutCompte,
} from '../api/src/domaine/comptes.js';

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

// Une page d'une liste : toutes les listes de l'API sont paginées, 50 lignes au plus.
export interface Page<T> {
  elements: T[];
  page: number;
  limite: number;
  total: number;
}

// Une ligne de GET /api/utilisateurs : actions contient seulement ce que l'administrateur
// connecté peut faire sur ce compte ; l'écran affiche un bouton par action.
export interface CompteAdministre {
  id: number;
  nom: string;
  email: string;
  statut: StatutCompte;
  roles: Role[];
  actions: ActionCompte[];
}

// Corps de PATCH /api/utilisateurs/:id : une action, avec les rôles quand elle en attribue.
export type ModificationCompte =
  { action: ActionAvecRoles; roles: Role[] } | { action: ActionSansRoles };

// Réponse de PATCH /api/utilisateurs/:id pour REINITIALISER_MOT_DE_PASSE : affiché une seule fois.
export interface ReponseReinitialisation {
  motDePasseProvisoire: string;
}

// Réponse d'une création (POST) : l'identifiant de ce qui vient d'être créé.
export interface ReponseCreation {
  id: number;
}

// Une ligne de GET /api/racks : le rack et son taux d'occupation.
export interface RackResume {
  id: number;
  code: string;
  nbNiveaux: number;
  emplacementsParNiveau: number;
  nbEmplacements: number;
  nbOccupes: number;
}

// Une boîte vue depuis un emplacement, ou un emplacement vu depuis une boîte : le code suffit.
export interface Reference {
  id: number;
  code: string;
}

// Un emplacement de GET /api/racks/:id ; code au format R2-N3-E5.
export interface EmplacementDuRack {
  id: number;
  code: string;
  niveau: number;
  numero: number;
  boite: Reference | null;
}

export interface RackDetail {
  id: number;
  code: string;
  nbNiveaux: number;
  emplacementsParNiveau: number;
  emplacements: EmplacementDuRack[];
}

// Une ligne de GET /api/boites : emplacement null tant que la boîte est « à ranger ».
export interface Boite {
  id: number;
  code: string;
  intitule: string;
  emplacement: Reference | null;
}
