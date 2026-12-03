// Seule source des rôles et des statuts d'un compte ; la base répète ces listes, un test les compare.

export const ROLES = ['DEMANDEUR', 'ARCHIVISTE', 'RESPONSABLE', 'ADMIN'] as const;
export type Role = (typeof ROLES)[number];

export const STATUTS_COMPTE = ['EN_ATTENTE', 'ACTIF', 'DESACTIVE'] as const;
export type StatutCompte = (typeof STATUTS_COMPTE)[number];
