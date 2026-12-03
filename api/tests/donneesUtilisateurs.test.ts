// Le changement de statut ne passe que si le statut lu n'a pas changé entre-temps.
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { changerStatut } from '../src/donnees/utilisateurs.js';
import { enTransaction } from '../src/donnees/transaction.js';
import { creerPoolTest, preparerBase } from './base.js';
import { creerCompte } from './comptesDeTest.js';

const pool = creerPoolTest();

beforeEach(() => preparerBase(pool));
afterAll(() => pool.end());

async function statut(id: number) {
  const resultat = await pool.query<{ statut: string }>(
    'SELECT statut FROM utilisateurs WHERE id = $1',
    [id],
  );
  return resultat.rows[0]?.statut;
}

describe('changerStatut', () => {
  it('change le statut quand il est encore celui qui a été lu', async () => {
    const id = await creerCompte(pool, 'fatou@exemple.test', { statut: 'EN_ATTENTE', roles: [] });

    const change = await enTransaction(pool, (client) =>
      changerStatut(client, id, 'EN_ATTENTE', 'ACTIF'),
    );

    expect(change).toBe(true);
    expect(await statut(id)).toBe('ACTIF');
  });

  it("ne change rien quand quelqu'un est passé avant : le statut lu est périmé", async () => {
    // Un autre administrateur vient d'activer le compte ; celui-ci croit encore lire « en attente ».
    const id = await creerCompte(pool, 'fatou@exemple.test', { statut: 'ACTIF' });

    const change = await enTransaction(pool, (client) =>
      changerStatut(client, id, 'EN_ATTENTE', 'DESACTIVE'),
    );

    expect(change).toBe(false);
    expect(await statut(id)).toBe('ACTIF');
  });
});
