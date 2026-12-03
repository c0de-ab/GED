// Appels des routes /api/auth : connexion, inscription, mot de passe, utilisateur connecté.
import type { UtilisateurConnecte } from '@ged/commun';
import { ErreurAppel, envoyer, lireJson } from './client';

// null quand personne n'est connecté : ce n'est pas une erreur, c'est un état.
export async function lireUtilisateurConnecte(): Promise<UtilisateurConnecte | null> {
  try {
    return await lireJson<UtilisateurConnecte>(await envoyer('GET', '/api/auth/moi'));
  } catch (erreur) {
    if (erreur instanceof ErreurAppel && erreur.statut === 401) return null;
    throw erreur;
  }
}

export async function seConnecter(email: string, motDePasse: string): Promise<void> {
  await envoyer('POST', '/api/auth/connexion', { email, motDePasse });
}

export async function sInscrire(nom: string, email: string, motDePasse: string): Promise<void> {
  await envoyer('POST', '/api/auth/inscription', { nom, email, motDePasse });
}

export async function seDeconnecter(): Promise<void> {
  await envoyer('POST', '/api/auth/deconnexion');
}

export async function changerMotDePasse(
  motDePasseActuel: string,
  nouveauMotDePasse: string,
): Promise<void> {
  await envoyer('POST', '/api/auth/mot-de-passe', { motDePasseActuel, nouveauMotDePasse });
}
