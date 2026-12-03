// SQL de la table sessions ; connect-pg-simple y range les sessions, ce fichier n'en fait que fermer.
import type { PoolClient } from 'pg';

// sess est le JSON écrit par express-session : utilisateurId y est rangé à la connexion.
export async function fermerAutresSessions(
  client: PoolClient,
  utilisateurId: number,
  sessionGardee: string,
): Promise<void> {
  await client.query(
    "DELETE FROM sessions WHERE (sess->>'utilisateurId')::bigint = $1 AND sid <> $2",
    [utilisateurId, sessionGardee],
  );
}
