// Les tests tournent l'un après l'autre sur la vraie base ged_test.
import { existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { defineConfig } from 'vitest/config';

// En local, l'URL de la base de test vient de .env ; dans la CI, elle est déjà dans l'environnement.
if (existsSync('../.env')) process.loadEnvFile('../.env');

export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts'],
    // Une seule base de test pour tous les fichiers : ils ne doivent pas la vider en même temps.
    fileParallelism: false,
    coverage: {
      provider: 'v8',
      include: ['src/**'],
      // Points d'entrée qui ne font qu'appeler du code testé ; le démarrage est vérifié par Docker.
      exclude: ['src/serveur.ts', 'src/migrer.ts', 'src/creerAdmin.ts'],
      // Un peu sous le niveau atteint : la CI échoue si la couverture recule.
      thresholds: { lines: 90, statements: 90, functions: 95, branches: 70 },
    },
    env: {
      DATABASE_URL: process.env.TEST_DATABASE_URL ?? '',
      // Secret fixe : les tests n'ont pas besoin du vrai, et la CI n'a pas de fichier .env.
      SESSION_SECRET: 'secret-de-session-reserve-aux-tests-uniquement',
      // Les PDF des tests vont dans le dossier temporaire du système, jamais dans le projet.
      DOSSIER_PDF: join(tmpdir(), 'ged-pdf-tests'),
    },
  },
});
