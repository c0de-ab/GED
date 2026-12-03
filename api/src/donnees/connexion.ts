// Ouvre le pool de connexions PostgreSQL et vérifie que la base répond.
import pg from 'pg';

// pg renvoie un bigint (type 20) en texte, par prudence au-delà de 2^53. Nos identifiants
// n'atteindront jamais cette taille : on les lit comme des nombres.
pg.types.setTypeParser(pg.types.builtins.INT8, Number);

export function creerPool(urlBase: string): pg.Pool {
  return new pg.Pool({ connectionString: urlBase });
}

export async function verifierBase(pool: pg.Pool): Promise<void> {
  await pool.query('SELECT 1');
}
