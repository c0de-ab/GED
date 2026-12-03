// Seul fichier qui lit process.env : la configuration est vérifiée une fois, au démarrage.
import { z } from 'zod';

const schema = z.object({
  DATABASE_URL: z.url(),
  PORT: z.coerce.number().int().positive().default(3000),
  // Signe le cookie de session : assez long pour ne pas être deviné.
  SESSION_SECRET: z.string().min(32, 'SESSION_SECRET doit faire au moins 32 caractères.'),
});

export interface Config {
  urlBase: string;
  port: number;
  secretSession: string;
}

export function lireConfig(env: NodeJS.ProcessEnv = process.env): Config {
  const resultat = schema.safeParse(env);
  if (!resultat.success) {
    throw new Error(`Configuration invalide :\n${z.prettifyError(resultat.error)}`);
  }
  return {
    urlBase: resultat.data.DATABASE_URL,
    port: resultat.data.PORT,
    secretSession: resultat.data.SESSION_SECRET,
  };
}
