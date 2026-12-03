// Seul fichier qui lit process.env : la configuration est vérifiée une fois, au démarrage.
import { z } from 'zod';

const schema = z.object({
  DATABASE_URL: z.url(),
  PORT: z.coerce.number().int().positive().default(3000),
});

export interface Config {
  urlBase: string;
  port: number;
}

export function lireConfig(env: NodeJS.ProcessEnv = process.env): Config {
  const resultat = schema.safeParse(env);
  if (!resultat.success) {
    throw new Error(`Configuration invalide :\n${z.prettifyError(resultat.error)}`);
  }
  return { urlBase: resultat.data.DATABASE_URL, port: resultat.data.PORT };
}
