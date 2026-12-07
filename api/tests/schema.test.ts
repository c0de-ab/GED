// La base garde ses propres garanties : listes identiques au domaine, historique immuable (R10).
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { ROLES, STATUTS_COMPTE } from '../src/domaine/comptes.js';
import { TYPES_DOCUMENT } from '../src/domaine/documents.js';
import { creerPoolTest, preparerBase } from './base.js';

const pool = creerPoolTest();

beforeEach(() => preparerBase(pool));
afterAll(() => pool.end());

// Lit les valeurs autorisées par une contrainte CHECK, par exemple CHECK (statut IN ('A', 'B')).
async function valeursAutorisees(contrainte: string): Promise<string[]> {
  const resultat = await pool.query<{ definition: string }>(
    'SELECT pg_get_constraintdef(oid) AS definition FROM pg_constraint WHERE conname = $1',
    [contrainte],
  );
  const definition = resultat.rows[0]?.definition ?? '';
  return [...definition.matchAll(/'([^']+)'::text/g)].map((trouve) => trouve[1] ?? '');
}

describe('listes répétées dans la base', () => {
  it('les rôles autorisés sont ceux du domaine', async () => {
    expect(await valeursAutorisees('ck_utilisateur_roles_role')).toEqual([...ROLES]);
  });

  it('les types de document autorisés sont ceux du domaine', async () => {
    expect(await valeursAutorisees('ck_documents_type')).toEqual([...TYPES_DOCUMENT]);
  });

  it('les statuts de compte autorisés sont ceux du domaine', async () => {
    expect(await valeursAutorisees('ck_utilisateurs_statut')).toEqual([...STATUTS_COMPTE]);
  });
});

describe('noms des contraintes', () => {
  it('chaque contrainte porte un nom choisi, préfixé selon sa nature', async () => {
    // migrations_appliquees appartient à l'outil de migration, pas au métier.
    const resultat = await pool.query<{ conname: string }>(
      `SELECT conname FROM pg_constraint
        WHERE connamespace = 'public'::regnamespace
          AND conrelid <> 'migrations_appliquees'::regclass`,
    );
    const sansPrefixe = resultat.rows
      .map((ligne) => ligne.conname)
      .filter((nom) => !/^(pk|fk|uq|ck)_/.test(nom));
    expect(sansPrefixe).toEqual([]);
  });
});

describe("R10 : l'historique ne se modifie pas", () => {
  beforeEach(async () => {
    await pool.query(
      "INSERT INTO historique (action, objet_type, objet_id) VALUES ('CREER_COMPTE', 'UTILISATEUR', 1)",
    );
  });

  it('refuse la modification d’une ligne', async () => {
    await expect(pool.query("UPDATE historique SET action = 'AUTRE'")).rejects.toThrow('R10');
  });

  it('refuse la suppression d’une ligne', async () => {
    await expect(pool.query('DELETE FROM historique')).rejects.toThrow('R10');
  });

  it('refuse le vidage de la table', async () => {
    await expect(pool.query('TRUNCATE historique')).rejects.toThrow('R10');
  });
});
