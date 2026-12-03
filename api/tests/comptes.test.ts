// Création du premier administrateur : compte, rôle et historique écrits ensemble.
import argon2 from 'argon2';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { ErreurMetier } from '../src/domaine/erreurs.js';
import { creerAdministrateur } from '../src/services/comptes.js';
import { creerPoolTest, preparerBase } from './base.js';

const pool = creerPoolTest();

beforeEach(() => preparerBase(pool));
afterAll(() => pool.end());

async function compterHistorique(): Promise<number> {
  const resultat = await pool.query<{ nombre: number }>(
    'SELECT count(*)::int AS nombre FROM historique',
  );
  return resultat.rows[0]?.nombre ?? 0;
}

describe('creerAdministrateur', () => {
  it('crée un compte actif, administrateur, au mot de passe à changer', async () => {
    const { id, motDePasseTemporaire } = await creerAdministrateur(pool, 'Awa', 'awa@exemple.test');

    const compte = await pool.query<{
      statut: string;
      mot_de_passe_a_changer: boolean;
      mot_de_passe_hash: string;
    }>('SELECT statut, mot_de_passe_a_changer, mot_de_passe_hash FROM utilisateurs WHERE id = $1', [
      id,
    ]);
    const ligne = compte.rows[0];
    expect(ligne?.statut).toBe('ACTIF');
    expect(ligne?.mot_de_passe_a_changer).toBe(true);
    // Le mot de passe n'est pas gardé tel quel, mais le hash le reconnaît.
    expect(ligne?.mot_de_passe_hash).not.toContain(motDePasseTemporaire);
    expect(await argon2.verify(ligne?.mot_de_passe_hash ?? '', motDePasseTemporaire)).toBe(true);

    const roles = await pool.query<{ role: string }>(
      'SELECT role FROM utilisateur_roles WHERE utilisateur_id = $1',
      [id],
    );
    expect(roles.rows.map((role) => role.role)).toEqual(['ADMIN']);
  });

  it("R10 : écrit la création dans l'historique", async () => {
    const { id } = await creerAdministrateur(pool, 'Awa', 'awa@exemple.test');

    const historique = await pool.query(
      'SELECT acteur_id, action, objet_type, objet_id, details FROM historique',
    );
    expect(historique.rows).toEqual([
      {
        acteur_id: null,
        action: 'CREER_COMPTE',
        objet_type: 'UTILISATEUR',
        objet_id: id,
        details: { roles: ['ADMIN'] },
      },
    ]);
  });

  it('refuse un e-mail déjà pris, même écrit avec d’autres majuscules', async () => {
    await creerAdministrateur(pool, 'Awa', 'awa@exemple.test');

    const doublon = creerAdministrateur(pool, 'Awa bis', 'AWA@Exemple.test');

    await expect(doublon).rejects.toThrow(ErreurMetier);
    await expect(doublon).rejects.toMatchObject({ nature: 'CONFLIT', champ: 'email' });
    // La transaction est annulée : pas de ligne d'historique pour le compte refusé.
    expect(await compterHistorique()).toBe(1);
  });
});
