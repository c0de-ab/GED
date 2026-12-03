// Route de santé : Docker et la supervision savent si l'API et sa base répondent.
import { Router } from 'express';
import type { Pool } from 'pg';
import { verifierBase } from '../donnees/connexion.js';
import { ErreurHttp } from './erreurs.js';

export function routeurSante(pool: Pool): Router {
  const routeur = Router();
  routeur.get('/health', async (_req, res) => {
    try {
      await verifierBase(pool);
    } catch (erreur) {
      throw new ErreurHttp(503, [{ code: '503', message: 'La base de données ne répond pas.' }], {
        cause: erreur,
      });
    }
    res.json({ statut: 'ok' });
  });
  return routeur;
}
