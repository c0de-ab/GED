// La route de santé répond selon l'état de la base, au format d'erreur commun.
import request from 'supertest';
import { afterAll, describe, expect, it } from 'vitest';
import { creerApp } from '../src/app.js';
import { creerPool } from '../src/donnees/connexion.js';
import { creerPoolTest } from './base.js';

const pool = creerPoolTest();
afterAll(() => pool.end());

describe('GET /api/health', () => {
  it('répond 200 quand la base répond', async () => {
    const reponse = await request(creerApp(pool)).get('/api/health');

    expect(reponse.status).toBe(200);
    expect(reponse.body).toEqual({ statut: 'ok' });
  });

  it('répond 503 quand la base est injoignable', async () => {
    // Le port 1 n'accepte aucune connexion : la base est injoignable à coup sûr.
    const poolInjoignable = creerPool('postgres://ged:ged@127.0.0.1:1/ged');
    try {
      const reponse = await request(creerApp(poolInjoignable)).get('/api/health');

      expect(reponse.status).toBe(503);
      expect(reponse.body).toEqual({
        erreurs: [{ code: '503', message: 'La base de données ne répond pas.' }],
      });
    } finally {
      await poolInjoignable.end();
    }
  });
});

describe('route inconnue', () => {
  it('répond 404 au format commun', async () => {
    const reponse = await request(creerApp(pool)).get('/api/inexistante');

    expect(reponse.status).toBe(404);
    expect(reponse.body).toEqual({ erreurs: [{ code: '404', message: 'Ressource introuvable.' }] });
  });
});
