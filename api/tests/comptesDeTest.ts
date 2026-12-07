// Crée en base des comptes prêts à l'emploi pour les tests des routes, et les connecte.
import type { Pool } from 'pg';
import type request from 'supertest';
import type { Role, StatutCompte } from '../src/domaine/comptes.js';
import { creerUtilisateur } from '../src/donnees/utilisateurs.js';
import { hacherMotDePasse } from '../src/services/motsDePasse.js';

export const MOT_DE_PASSE_DE_TEST = 'mot-de-passe-de-test';

// argon2 est lent exprès : le hachage du mot de passe de test se calcule une fois pour tous les
// comptes, sinon chaque test paie le sien et frôle le délai de 5 s sous la mesure de couverture.
let hashDeTest: Promise<string> | undefined;
function hashDuMotDePasseDeTest(): Promise<string> {
  hashDeTest ??= hacherMotDePasse(MOT_DE_PASSE_DE_TEST);
  return hashDeTest;
}

export async function creerCompte(
  pool: Pool,
  email: string,
  {
    statut = 'ACTIF',
    roles = ['DEMANDEUR'],
    nom = 'Compte de test',
  }: { statut?: StatutCompte; roles?: Role[]; nom?: string } = {},
): Promise<number> {
  const client = await pool.connect();
  try {
    return await creerUtilisateur(client, {
      nom,
      email,
      motDePasseHash: await hashDuMotDePasseDeTest(),
      statut,
      roles,
    });
  } finally {
    client.release();
  }
}

export function seConnecter(
  agent: request.Agent,
  email: string,
  motDePasse = MOT_DE_PASSE_DE_TEST,
) {
  return agent.post('/api/auth/connexion').send({ email, motDePasse });
}
