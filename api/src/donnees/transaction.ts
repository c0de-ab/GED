// Ouvre une transaction : tout ce que fait l'action est validé ensemble, ou rien ne l'est.
import type { Pool, PoolClient } from 'pg';

export async function enTransaction<T>(
  pool: Pool,
  action: (client: PoolClient) => Promise<T>,
): Promise<T> {
  const client = await pool.connect();
  try {
    return await dansTransaction(client, action);
  } finally {
    client.release();
  }
}

// Pour un client déjà pris dans le pool, par exemple celui qui tient le verrou des migrations.
export async function dansTransaction<T>(
  client: PoolClient,
  action: (client: PoolClient) => Promise<T>,
): Promise<T> {
  await client.query('BEGIN');
  try {
    const resultat = await action(client);
    await client.query('COMMIT');
    return resultat;
  } catch (erreur) {
    await client.query('ROLLBACK');
    throw erreur;
  }
}
