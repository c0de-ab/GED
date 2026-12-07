// Les mots affichés pour les rôles, les statuts, les types de document et les dates : écrits une fois, lus par toutes les pages.
import type { Role, StatutCompte, TypeDocument } from '@ged/commun';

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

export const LIBELLES_TYPES_DOCUMENT: Record<TypeDocument, string> = {
  CONTRAT_PRESTATION: 'Contrat de prestation',
  AVENANT: 'Avenant',
  BON_COMMANDE: 'Bon de commande',
};

const DATE_EN_LETTRES = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'long', timeZone: 'UTC' });

// « 2026-03-15 » devient « 15 mars 2026 ». Lue en temps universel : une date sans heure ne doit
// pas reculer d'un jour selon le fuseau du poste.
export function dateEnLettres(dateIso: string): string {
  return DATE_EN_LETTRES.format(new Date(`${dateIso}T00:00:00Z`));
}
