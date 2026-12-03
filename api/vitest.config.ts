// Les tests tournent l'un après l'autre sur la vraie base ged_test.
import { existsSync } from 'node:fs';
import { defineConfig } from 'vitest/config';

// En local, l'URL de la base de test vient de .env ; dans la CI, elle est déjà dans l'environnement.
if (existsSync('../.env')) process.loadEnvFile('../.env');

export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts'],
    // Une seule base de test pour tous les fichiers : ils ne doivent pas la vider en même temps.
    fileParallelism: false,
    env: {
      DATABASE_URL: process.env.TEST_DATABASE_URL ?? '',
      // Secret fixe : les tests n'ont pas besoin du vrai, et la CI n'a pas de fichier .env.
      SESSION_SECRET: 'secret-de-session-reserve-aux-tests-uniquement',
    },
  },
});
