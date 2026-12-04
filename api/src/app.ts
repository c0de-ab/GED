// Assemble l'application Express ; la base est reçue en paramètre pour que les tests choisissent la leur.
import express from 'express';
import helmet from 'helmet';
import type { Pool } from 'pg';
import { routeurAuth } from './routes/auth.js';
import { routeurDocuments } from './routes/documents.js';
import { gererErreurs, routeIntrouvable } from './routes/erreurs.js';
import { routeurSalle } from './routes/salle.js';
import { routeurSante } from './routes/sante.js';
import { middlewareSession } from './routes/session.js';
import { routeurUtilisateurs } from './routes/utilisateurs.js';

export interface DependancesApp {
  pool: Pool;
  secretSession: string;
  dossierPdf: string;
}

export function creerApp({ pool, secretSession, dossierPdf }: DependancesApp): express.Express {
  const app = express();
  // Un seul relais devant l'API (Vite en développement, nginx en production) : son en-tête
  // X-Forwarded-For donne la vraie adresse, et la limite des tentatives vaut par personne.
  app.set('trust proxy', 1);
  app.use(helmet());
  app.use(express.json({ limit: '100kb' }));
  app.use('/api', routeurSante(pool));
  app.use(
    '/api',
    middlewareSession(pool, secretSession),
    routeurAuth(pool),
    routeurUtilisateurs(pool),
    routeurSalle(pool),
    routeurDocuments(pool, dossierPdf),
  );
  app.use(routeIntrouvable);
  app.use(gererErreurs);
  return app;
}
