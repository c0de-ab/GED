// Les migrations s'appliquent dans l'ordre, une seule fois, et entières ou pas du tout.
import { fileURLToPath } from 'node:url';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { appliquerMigrations } from '../src/donnees/migrations.js';
import { creerPoolTest, viderBase } from './base.js';

const pool = creerPoolTest();
const dossierExemples = (nom: string) =>
  fileURLToPath(new URL(`./exemples-migrations/${nom}`, import.meta.url));

async function tableExiste(nom: string): Promise<boolean> {
  const resultat = await pool.query<{ existe: boolean }>(
    'SELECT to_regclass($1) IS NOT NULL AS existe',
    [nom],
  );
  return resultat.rows[0]?.existe ?? false;
}

beforeEach(() => viderBase(pool));
afterAll(() => pool.end());

describe('appliquerMigrations', () => {
  it("applique les fichiers dans l'ordre de leur numéro", async () => {
    // 0002 ajoute une ligne dans la table créée par 0001 : il échouerait s'il passait en premier.
    const appliquees = await appliquerMigrations(pool, dossierExemples('valides'));

    expect(appliquees).toEqual(['0001_creer_table.sql', '0002_remplir_table.sql']);
    expect(await tableExiste('exemple')).toBe(true);
  });

  it("n'applique pas deux fois la même migration", async () => {
    await appliquerMigrations(pool, dossierExemples('valides'));

    const secondeFois = await appliquerMigrations(pool, dossierExemples('valides'));

    expect(secondeFois).toEqual([]);
    const lignes = await pool.query('SELECT * FROM exemple');
    expect(lignes.rowCount).toBe(1);
  });

  it('annule entièrement une migration qui échoue', async () => {
    await expect(appliquerMigrations(pool, dossierExemples('en-echec'))).rejects.toThrow(
      'La migration 0002_en_echec.sql a échoué',
    );

    // 0001 est conservée ; 0002 crée une table puis échoue : la table n'existe pas.
    expect(await tableExiste('exemple')).toBe(true);
    expect(await tableExiste('jamais_creee')).toBe(false);
    const enregistrees = await pool.query<{ nom: string }>('SELECT nom FROM migrations_appliquees');
    expect(enregistrees.rows.map((ligne) => ligne.nom)).toEqual(['0001_creer_table.sql']);
  });
});
