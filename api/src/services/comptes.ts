// Actions sur les comptes : chacune dans une transaction, historique compris (R10).
import type { Pool } from 'pg';
import { ajouterHistorique } from '../donnees/historique.js';
import { enTransaction } from '../donnees/transaction.js';
import { creerUtilisateur } from '../donnees/utilisateurs.js';
import { genererMotDePasse, hacherMotDePasse } from './motsDePasse.js';

export interface AdministrateurCree {
  id: number;
  // Affiché une seule fois par le script ; seul son hash est gardé en base.
  motDePasse: string;
}

export async function creerAdministrateur(
  pool: Pool,
  nom: string,
  email: string,
): Promise<AdministrateurCree> {
  const motDePasse = genererMotDePasse();
  // Hacher avant d'ouvrir la transaction : argon2 prend du temps, la connexion reste libre.
  const motDePasseHash = await hacherMotDePasse(motDePasse);
  const id = await enTransaction(pool, async (client) => {
    const nouvelId = await creerUtilisateur(client, {
      nom,
      email,
      motDePasseHash,
      statut: 'ACTIF',
      roles: ['ADMIN'],
    });
    // acteurId null : le premier administrateur est créé par un script, pas par une personne.
    await ajouterHistorique(client, {
      acteurId: null,
      action: 'CREER_COMPTE',
      objetType: 'UTILISATEUR',
      objetId: nouvelId,
      details: { roles: ['ADMIN'] },
    });
    return nouvelId;
  });
  return { id, motDePasse };
}
