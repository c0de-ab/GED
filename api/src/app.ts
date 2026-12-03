// Assemble l'application Express ; la base est reçue en paramètre pour que les tests choisissent la leur.
import express from 'express';
import helmet from 'helmet';
import type { Pool } from 'pg';
import { routeurAuth } from './routes/auth.js';
import { gererErreurs, routeIntrouvable } from './routes/erreurs.js';
import { routeurSante } from './routes/sante.js';
import { middlewareSession } from './routes/session.js';

export interface DependancesApp {
  pool: Pool;
  secretSession: string;
}

export function creerApp({ pool, secretSession }: DependancesApp): express.Express {
  const app = express();
  app.use(helmet());
  app.use(express.json({ limit: '100kb' }));
  app.use('/api', routeurSante(pool));
  app.use('/api', middlewareSession(pool, secretSession), routeurAuth(pool));
  app.use(routeIntrouvable);
  app.use(gererErreurs);
  return app;
}
