// Script lancé avant le serveur : met la base au niveau des fichiers de api/migrations/.
import { lireConfig } from './config.js';
import { creerPool } from './donnees/connexion.js';
import { appliquerMigrations, DOSSIER_MIGRATIONS } from './donnees/migrations.js';

const pool = creerPool(lireConfig().urlBase);
try {
  const appliquees = await appliquerMigrations(pool, DOSSIER_MIGRATIONS);
  console.log(
    appliquees.length === 0
      ? 'Base déjà à jour.'
      : `Migrations appliquées : ${appliquees.join(', ')}`,
  );
} finally {
  await pool.end();
}
