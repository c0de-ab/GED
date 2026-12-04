// Serveur de développement, construction de l'écran et configuration des tests.
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // Le même raccourci @/ que dans tsconfig.json.
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  server: {
    // Une seule origine : le navigateur appelle /api ici, Vite transmet à l'API locale.
    proxy: { '/api': 'http://localhost:3000' },
  },
  test: {
    environment: 'jsdom',
    include: ['tests/**/*.test.{ts,tsx}'],
    setupFiles: ['tests/preparation.ts'],
    coverage: {
      provider: 'v8',
      include: ['src/**'],
      // Point d'entrée qui ne fait que monter l'application testée.
      exclude: ['src/main.tsx'],
      // Un peu sous le niveau atteint : la CI échoue si la couverture recule.
      thresholds: { lines: 90, statements: 88, functions: 85, branches: 80 },
    },
  },
});
