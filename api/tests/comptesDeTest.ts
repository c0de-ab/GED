// Crée en base des comptes prêts à l'emploi pour les tests des routes.
import type { Pool } from 'pg';
import type { Role, StatutCompte } from '../src/domaine/comptes.js';
import { creerUtilisateur } from '../src/donnees/utilisateurs.js';
import { hacherMotDePasse } from '../src/services/motsDePasse.js';

export const MOT_DE_PASSE_DE_TEST = 'mot-de-passe-de-test';

export async function creerCompte(
  pool: Pool,
  email: string,
  { statut = 'ACTIF', roles = ['DEMANDEUR'] }: { statut?: StatutCompte; roles?: Role[] } = {},
): Promise<number> {
  const client = await pool.connect();
  try {
    return await creerUtilisateur(client, {
      nom: 'Compte de test',
      email,
      motDePasseHash: await hacherMotDePasse(MOT_DE_PASSE_DE_TEST),
      statut,
      roles,
    });
  } finally {
    client.release();
  }
}
