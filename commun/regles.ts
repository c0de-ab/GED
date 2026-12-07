// Valeurs de règles que l'écran affiche ; elles restent définies une seule fois, dans le domaine.
// Seul l'écran importe ce fichier : l'API lit directement son domaine.
export {
  attribueDesRoles,
  LONGUEUR_MINIMALE_MOT_DE_PASSE,
  ROLES,
  ROLES_INCOMPATIBLES,
} from '../api/src/domaine/comptes.js';
export {
  codeEmplacement,
  EMPLACEMENTS_PAR_NIVEAU_MAXIMUM,
  NIVEAUX_MAXIMUM,
} from '../api/src/domaine/salle.js';
export {
  estUnPdf,
  ROLES_LECTEURS_DOCUMENTS,
  TAILLE_MAXIMALE_PDF,
  TYPES_DOCUMENT,
} from '../api/src/domaine/documents.js';
