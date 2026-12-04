// Les documents : types permis, taille et forme d'un PDF, et qui lit un PDF confidentiel (R9).
import type { Role } from './comptes.js';

// Seule source des types ; la base répète cette liste (ck_documents_type), un test la compare.
export const TYPES_DOCUMENT = ['CONTRAT_PRESTATION', 'AVENANT', 'BON_COMMANDE'] as const;
export type TypeDocument = (typeof TYPES_DOCUMENT)[number];

export const TAILLE_MAXIMALE_PDF = 10 * 1024 * 1024;

// Un PDF commence toujours par « %PDF- » : on le reconnaît à ses premiers octets, pas à son nom
// ni au type que le navigateur annonce, que n'importe qui peut falsifier.
const SIGNATURE_PDF = Buffer.from('%PDF-', 'ascii');

export function estUnPdf(octets: Uint8Array): boolean {
  return Buffer.from(octets.subarray(0, SIGNATURE_PDF.length)).equals(SIGNATURE_PDF);
}

// R9 : les rôles qui lisent tout PDF confidentiel. La consultation accordée (étape 5c) élargira
// ce droit document par document.
export const ROLES_LECTEURS_CONFIDENTIEL: readonly Role[] = ['ARCHIVISTE', 'RESPONSABLE'];
