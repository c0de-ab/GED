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

// 23505 est le code PostgreSQL d'une valeur unique en double ; le nom dit quelle contrainte.
export function estViolationUnicite(erreur: unknown, contrainte: string): boolean {
  return (
    typeof erreur === 'object' &&
    erreur !== null &&
    'code' in erreur &&
    erreur.code === '23505' &&
    'constraint' in erreur &&
    erreur.constraint === contrainte
  );
}
