// Petits outils partagés par les fichiers de données pour lire les résultats et les erreurs de pg.
import type { Pool, PoolClient, QueryResult, QueryResultRow } from 'pg';

// Une lecture seule passe par le pool ; dans une transaction, elle passe par son client.
export type Executeur = Pool | PoolClient;

// Pour une requête qui renvoie toujours une ligne, comme un INSERT ... RETURNING.
export function uneLigne<T extends QueryResultRow>(resultat: QueryResult<T>): T {
  const ligne = resultat.rows[0];
  if (ligne === undefined) throw new Error('La requête devait renvoyer une ligne.');
  return ligne;
}

// Une contrainte violée, reconnue par son nom : chaque contrainte porte un nom unique (pk_, fk_,
// uq_, ck_), qui dit à lui seul laquelle a refusé l'écriture.
export function estViolation(erreur: unknown, contrainte: string): boolean {
  return (
    typeof erreur === 'object' &&
    erreur !== null &&
    'constraint' in erreur &&
    erreur.constraint === contrainte
  );
}
