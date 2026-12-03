// Script lancé avant le serveur : met la base au niveau des fichiers de api/migrations/.
import { fileURLToPath } from 'node:url';
import { lireConfig } from './config.js';
import { creerPool } from './donnees/connexion.js';
import { appliquerMigrations } from './donnees/migrations.js';

// Même chemin depuis src/ (développement) et depuis dist/ (image Docker).
const dossier = fileURLToPath(new URL('../migrations', import.meta.url));

const pool = creerPool(lireConfig().urlBase);
try {
  const appliquees = await appliquerMigrations(pool, dossier);
  console.log(
    appliquees.length === 0
      ? 'Base déjà à jour.'
      : `Migrations appliquées : ${appliquees.join(', ')}`,
  );
} finally {
  await pool.end();
}
