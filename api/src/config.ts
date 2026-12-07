// Seul fichier qui lit process.env : la configuration est vérifiée une fois, au démarrage.
import { resolve } from 'node:path';
import { z } from 'zod';

// La valeur d'exemple de .env.example : la garder serait utiliser un secret connu de tous.
const VALEUR_EXEMPLE = 'change-moi';

const sansValeurExemple = (valeur: string) => !valeur.includes(VALEUR_EXEMPLE);
const messageExemple = (nom: string) =>
  `${nom} garde la valeur d'exemple « ${VALEUR_EXEMPLE} » : remplacez-la dans .env.`;

const schema = z.object({
  DATABASE_URL: z.url().refine(sansValeurExemple, messageExemple('DATABASE_URL')),
  // Signe le cookie de session : assez long pour ne pas être deviné.
  SESSION_SECRET: z
    .string()
    .min(32, 'SESSION_SECRET doit faire au moins 32 caractères.')
    .refine(sansValeurExemple, messageExemple('SESSION_SECRET')),
  // Dossier des PDF, hors de tout dossier servi au public ; dans Docker, un volume à part.
  DOSSIER_PDF: z.string().min(1).default('fichiers'),
});

// Fixe : nginx, le proxy de Vite et Docker Compose transmettent /api à ce port.
const PORT_API = 3000;

export interface Config {
  urlBase: string;
  port: number;
  secretSession: string;
  dossierPdf: string;
}

export function lireConfig(env: NodeJS.ProcessEnv = process.env): Config {
  const resultat = schema.safeParse(env);
  if (!resultat.success) {
    throw new Error(`Configuration invalide :\n${z.prettifyError(resultat.error)}`);
  }
  return {
    urlBase: resultat.data.DATABASE_URL,
    port: PORT_API,
    secretSession: resultat.data.SESSION_SECRET,
    // Chemin absolu : le même dossier, quel que soit le répertoire d'où l'API est lancée.
    dossierPdf: resolve(resultat.data.DOSSIER_PDF),
  };
}
