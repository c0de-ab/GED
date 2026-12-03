// Inscription, connexion et relecture du compte connecté.
import type { Pool } from 'pg';
import { refuserSiConnexionImpossible, type Role } from '../domaine/comptes.js';
import { ErreurMetier } from '../domaine/erreurs.js';
import { ajouterHistorique } from '../donnees/historique.js';
import { enTransaction } from '../donnees/transaction.js';
import {
  creerUtilisateur,
  trouverParEmail,
  trouverParId,
  type Compte,
} from '../donnees/utilisateurs.js';
import { hacherMotDePasse, verifierMotDePasse } from './motsDePasse.js';

export interface UtilisateurConnecte {
  id: number;
  nom: string;
  email: string;
  roles: Role[];
}

export interface Inscription {
  nom: string;
  email: string;
  motDePasse: string;
}

// Le compte attend qu'un administrateur l'active et lui donne ses rôles.
export async function inscrire(pool: Pool, inscription: Inscription): Promise<void> {
  const motDePasseHash = await hacherMotDePasse(inscription.motDePasse);
  try {
    await enTransaction(pool, async (client) => {
      const id = await creerUtilisateur(client, {
        nom: inscription.nom,
        email: inscription.email,
        motDePasseHash,
        statut: 'EN_ATTENTE',
        roles: [],
      });
      await ajouterHistorique(client, {
        acteurId: id,
        action: 'INSCRIRE',
        objetType: 'UTILISATEUR',
        objetId: id,
        details: {},
      });
    });
  } catch (erreur) {
    // E-mail déjà pris : on se tait, pour que l'inscription ne dise pas qui a déjà un compte.
    if (erreur instanceof ErreurMetier && erreur.champ === 'email') return;
    throw erreur;
  }
}

export async function verifierIdentifiants(
  pool: Pool,
  email: string,
  motDePasse: string,
): Promise<UtilisateurConnecte> {
  const compte = await trouverParEmail(pool, email);
  const motDePasseJuste = await verifierMotDePasse(compte?.motDePasseHash ?? null, motDePasse);
  if (compte === null || !motDePasseJuste) {
    // Même message pour un e-mail inconnu et un mauvais mot de passe.
    throw new ErreurMetier('NON_CONNECTE', '401', 'E-mail ou mot de passe incorrect.');
  }
  refuserSiConnexionImpossible(compte.statut);
  return versUtilisateurConnecte(compte);
}

// Relu à chaque requête : un compte désactivé perd l'accès tout de suite, sans attendre
// la fin de sa session.
export async function lireCompteConnecte(
  pool: Pool,
  id: number,
): Promise<UtilisateurConnecte | null> {
  const compte = await trouverParId(pool, id);
  if (compte?.statut !== 'ACTIF') return null;
  return versUtilisateurConnecte(compte);
}

function versUtilisateurConnecte(compte: Compte): UtilisateurConnecte {
  return { id: compte.id, nom: compte.nom, email: compte.email, roles: compte.roles };
}
