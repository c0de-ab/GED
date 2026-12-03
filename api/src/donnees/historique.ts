// SQL de la table historique : on y ajoute des lignes, jamais on ne les change (R10).
import type { PoolClient } from 'pg';
import type { ActionHistorique, TypeObjet } from '../domaine/historique.js';

export interface LigneHistorique {
  // null quand l'action vient d'un script et non d'une personne connectée.
  acteurId: number | null;
  action: ActionHistorique;
  objetType: TypeObjet;
  objetId: number;
  details: Record<string, unknown>;
}

export async function ajouterHistorique(client: PoolClient, ligne: LigneHistorique): Promise<void> {
  await client.query(
    `INSERT INTO historique (acteur_id, action, objet_type, objet_id, details)
     VALUES ($1, $2, $3, $4, $5)`,
    [ligne.acteurId, ligne.action, ligne.objetType, ligne.objetId, ligne.details],
  );
}
