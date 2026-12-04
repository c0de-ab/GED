// La salle d'archives : limites d'un rack et code d'un emplacement.

// Bornes d'un rack, reprises par la base (ck_racks_*) et lues par l'écran pour son formulaire.
export const NIVEAUX_MAXIMUM = 10;
export const EMPLACEMENTS_PAR_NIVEAU_MAXIMUM = 20;

// R2-N3-E5 : rack R2, niveau 3, emplacement 5. Calculé, jamais stocké : renommer un rack
// renomme tous ses emplacements.
export function codeEmplacement(codeRack: string, niveau: number, numero: number): string {
  return `${codeRack}-N${String(niveau)}-E${String(numero)}`;
}
