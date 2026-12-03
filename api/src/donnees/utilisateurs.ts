// SQL de la table utilisateurs et de ses rôles.
import type { PoolClient } from 'pg';
import type { Role, StatutCompte } from '../domaine/comptes.js';
import { ErreurMetier } from '../domaine/erreurs.js';
import { estViolationUnicite, uneLigne } from './outilsPg.js';

export interface NouvelUtilisateur {
  nom: string;
  email: string;
  motDePasseHash: string;
  statut: StatutCompte;
  motDePasseAChanger: boolean;
  roles: readonly Role[];
}

export async function creerUtilisateur(
  client: PoolClient,
  utilisateur: NouvelUtilisateur,
): Promise<number> {
  const id = await insererUtilisateur(client, utilisateur);
  // unnest insère toutes les lignes de rôles en une requête, quel que soit leur nombre.
  await client.query(
    'INSERT INTO utilisateur_roles (utilisateur_id, role) SELECT $1, unnest($2::text[])',
    [id, utilisateur.roles],
  );
  return id;
}

async function insererUtilisateur(
  client: PoolClient,
  utilisateur: NouvelUtilisateur,
): Promise<number> {
  try {
    const resultat = await client.query<{ id: number }>(
      `INSERT INTO utilisateurs (nom, email, mot_de_passe_hash, statut, mot_de_passe_a_changer)
       VALUES ($1, $2, $3, $4, $5) RETURNING id`,
      [
        utilisateur.nom,
        utilisateur.email,
        utilisateur.motDePasseHash,
        utilisateur.statut,
        utilisateur.motDePasseAChanger,
      ],
    );
    return uneLigne(resultat).id;
  } catch (erreur) {
    if (estViolationUnicite(erreur, 'uq_utilisateurs_email')) {
      throw new ErreurMetier('CONFLIT', '409', 'Un compte existe déjà avec cet e-mail.', 'email');
    }
    throw erreur;
  }
}
