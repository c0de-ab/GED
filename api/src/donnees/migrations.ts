// Applique dans l'ordre les fichiers SQL d'un dossier qui ne l'ont pas encore été.
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Pool, PoolClient } from 'pg';
import { dansTransaction } from './transaction.js';

// Même chemin depuis src/ (développement) et depuis dist/ (image Docker).
export const DOSSIER_MIGRATIONS = fileURLToPath(new URL('../../migrations', import.meta.url));

// Numéro fixe : deux démarrages simultanés n'appliquent pas les migrations en même temps.
const VERROU_MIGRATIONS = 4_210_001;

export async function appliquerMigrations(pool: Pool, dossier: string): Promise<string[]> {
  const client = await pool.connect();
  try {
    await client.query('SELECT pg_advisory_lock($1)', [VERROU_MIGRATIONS]);
    const dejaAppliquees = await lireMigrationsAppliquees(client);
    const aAppliquer = (await listerFichiers(dossier)).filter((nom) => !dejaAppliquees.has(nom));
    for (const nom of aAppliquer) {
      await appliquerUne(client, nom, await readFile(join(dossier, nom), 'utf8'));
    }
    return aAppliquer;
  } finally {
    await client.query('SELECT pg_advisory_unlock($1)', [VERROU_MIGRATIONS]);
    client.release();
  }
}

async function lireMigrationsAppliquees(client: PoolClient): Promise<Set<string>> {
  await client.query(`
    CREATE TABLE IF NOT EXISTS migrations_appliquees (
      nom text PRIMARY KEY,
      appliquee_le timestamptz NOT NULL DEFAULT now()
    )`);
  const resultat = await client.query<{ nom: string }>('SELECT nom FROM migrations_appliquees');
  return new Set(resultat.rows.map((ligne) => ligne.nom));
}

// Les fichiers sont numérotés sur quatre chiffres (0001_...) : l'ordre alphabétique est l'ordre voulu.
async function listerFichiers(dossier: string): Promise<string[]> {
  const fichiers = await readdir(dossier);
  return fichiers.filter((nom) => nom.endsWith('.sql')).sort((a, b) => a.localeCompare(b));
}

// Une migration passe entière ou pas du tout, enregistrement compris.
async function appliquerUne(client: PoolClient, nom: string, sql: string): Promise<void> {
  try {
    await dansTransaction(client, async () => {
      await client.query(sql);
      await client.query('INSERT INTO migrations_appliquees (nom) VALUES ($1)', [nom]);
    });
  } catch (erreur) {
    throw new Error(`La migration ${nom} a échoué`, { cause: erreur });
  }
}
