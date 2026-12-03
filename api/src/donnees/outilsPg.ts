// Petits outils partagés par les fichiers de données pour lire les résultats et les erreurs de pg.
import type { QueryResult, QueryResultRow } from 'pg';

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
