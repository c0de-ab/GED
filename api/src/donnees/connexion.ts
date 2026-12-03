// Ouvre le pool de connexions PostgreSQL et vérifie que la base répond.
import pg from 'pg';

export function creerPool(urlBase: string): pg.Pool {
  return new pg.Pool({ connectionString: urlBase });
}

export async function verifierBase(pool: pg.Pool): Promise<void> {
  await pool.query('SELECT 1');
}
