// Les mots affichés pour les rôles et les statuts : écrits une fois, lus par toutes les pages.
import type { Role, StatutCompte } from '@ged/commun';

export const LIBELLES_ROLES: Record<Role, string> = {
  DEMANDEUR: 'Demandeur',
  ARCHIVISTE: 'Archiviste',
  RESPONSABLE: 'Responsable',
  ADMIN: 'Administrateur',
};

export const LIBELLES_STATUTS: Record<StatutCompte, string> = {
  EN_ATTENTE: 'En attente',
  ACTIF: 'Actif',
  DESACTIVE: 'Désactivé',
};

export function listeDesRoles(roles: readonly Role[]): string {
  return roles.map((role) => LIBELLES_ROLES[role]).join(', ');
}
