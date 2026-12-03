// SQL de la table sessions ; connect-pg-simple y range les sessions, ce fichier n'en fait que fermer.
import type { PoolClient } from 'pg';

// Ferme les sessions d'une personne ; sessionGardee à null les ferme toutes.
// sess est le JSON écrit par express-session : utilisateurId y est rangé à la connexion.
export async function fermerSessions(
  client: PoolClient,
  utilisateurId: number,
  sessionGardee: string | null,
): Promise<void> {
  await client.query(
    "DELETE FROM sessions WHERE (sess->>'utilisateurId')::bigint = $1 AND sid IS DISTINCT FROM $2",
    [utilisateurId, sessionGardee],
  );
}
