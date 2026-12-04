// Outils des tests qui utilisent la vraie base PostgreSQL de test.
import type { Express } from 'express';
import type { Pool } from 'pg';
import { creerApp } from '../src/app.js';
import { lireConfig } from '../src/config.js';
import { creerPool } from '../src/donnees/connexion.js';
import { appliquerMigrations, DOSSIER_MIGRATIONS } from '../src/donnees/migrations.js';

export function creerPoolTest(): Pool {
  return creerPool(lireConfig().urlBase);
}

export function creerAppTest(pool: Pool): Express {
  const { secretSession, dossierPdf } = lireConfig();
  return creerApp({ pool, secretSession, dossierPdf });
}

// Repart d'une base vide. Refuse toute base dont le nom ne finit pas par _test, pour ne jamais
// effacer la base de développement par erreur.
export async function viderBase(pool: Pool): Promise<void> {
  const resultat = await pool.query<{ nom: string }>('SELECT current_database() AS nom');
  const nom = resultat.rows[0]?.nom ?? '';
  if (!nom.endsWith('_test')) {
    throw new Error(`Refus de vider la base « ${nom} » : son nom doit finir par _test.`);
  }
  await pool.query('DROP SCHEMA public CASCADE; CREATE SCHEMA public;');
}

// Base vide, puis les vraies migrations de api/migrations/ : l'état d'une installation neuve.
export async function preparerBase(pool: Pool): Promise<void> {
  await viderBase(pool);
  await appliquerMigrations(pool, DOSSIER_MIGRATIONS);
}
