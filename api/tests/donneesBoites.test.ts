// R1 sur un vrai PostgreSQL : deux boîtes ne partagent jamais un emplacement, même rangées au
// même instant par deux transactions qui se croisent.
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { ErreurMetier } from '../src/domaine/erreurs.js';
import { changerEmplacement, creerBoite } from '../src/donnees/boites.js';
import { creerRack } from '../src/donnees/racks.js';
import { enTransaction } from '../src/donnees/transaction.js';
import { creerPoolTest, preparerBase } from './base.js';

const pool = creerPoolTest();

beforeEach(() => preparerBase(pool));
afterAll(() => pool.end());

// Un rack d'un seul emplacement, et deux boîtes à ranger.
async function salleDeTest() {
  return enTransaction(pool, async (client) => {
    const rack = await creerRack(client, { code: 'R1', nbNiveaux: 1, emplacementsParNiveau: 1 });
    const emplacement = await client.query<{ id: number }>(
      'SELECT id FROM emplacements WHERE rack_id = $1',
      [rack],
    );
    const emplacementId = emplacement.rows[0]?.id ?? 0;
    const boiteA = await creerBoite(client, { code: 'B-1', intitule: 'A', emplacementId: null });
    const boiteB = await creerBoite(client, { code: 'B-2', intitule: 'B', emplacementId: null });
    return { emplacementId, boiteA, boiteB };
  });
}

describe('R1 : une boîte par emplacement', () => {
  it('refuse une deuxième boîte sur un emplacement occupé', async () => {
    const { emplacementId, boiteA, boiteB } = await salleDeTest();
    await enTransaction(pool, (client) => changerEmplacement(client, boiteA, emplacementId));

    const seconde = enTransaction(pool, (client) =>
      changerEmplacement(client, boiteB, emplacementId),
    );

    await expect(seconde).rejects.toMatchObject({ code: 'R1', nature: 'CONFLIT' });
  });

  it('refuse la seconde de deux transactions qui rangent au même instant', async () => {
    const { emplacementId, boiteA, boiteB } = await salleDeTest();
    // La première range sa boîte et garde sa transaction ouverte, sans valider.
    const premiere = await pool.connect();
    await premiere.query('BEGIN');
    await changerEmplacement(premiere, boiteA, emplacementId);

    // La seconde attend que la première se termine : la base la fait patienter, puis tranche.
    const seconde = enTransaction(pool, (client) =>
      changerEmplacement(client, boiteB, emplacementId),
    );
    await premiere.query('COMMIT');
    premiere.release();

    await expect(seconde).rejects.toBeInstanceOf(ErreurMetier);
    await expect(seconde).rejects.toMatchObject({ code: 'R1' });
    const occupants = await pool.query('SELECT id FROM boites WHERE emplacement_id = $1', [
      emplacementId,
    ]);
    expect(occupants.rows).toEqual([{ id: boiteA }]);
  });
});
