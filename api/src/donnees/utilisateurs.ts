// SQL de la table utilisateurs et de ses rôles.
import type { PoolClient } from 'pg';
import type { Role, StatutCompte } from '../domaine/comptes.js';
import { ErreurMetier } from '../domaine/erreurs.js';
import { estViolationUnicite, uneLigne, type Executeur } from './outilsPg.js';

export interface Compte {
  id: number;
  nom: string;
  email: string;
  motDePasseHash: string;
  statut: StatutCompte;
  roles: Role[];
}

// Les contraintes ck_utilisateurs_statut et ck_utilisateur_roles_role garantissent ces types.
interface LigneCompte {
  id: number;
  nom: string;
  email: string;
  mot_de_passe_hash: string;
  statut: StatutCompte;
  roles: Role[];
}

// Un compte et ses rôles en une ligne ; FILTER donne une liste vide à un compte sans rôle.
const SELECT_COMPTE = `
  SELECT u.id, u.nom, u.email, u.mot_de_passe_hash, u.statut,
         coalesce(array_agg(r.role ORDER BY r.role) FILTER (WHERE r.role IS NOT NULL), '{}') AS roles
    FROM utilisateurs u
    LEFT JOIN utilisateur_roles r ON r.utilisateur_id = u.id`;

export async function trouverParEmail(executeur: Executeur, email: string): Promise<Compte | null> {
  // lower() des deux côtés : la même expression que l'index uq_utilisateurs_email, qui sert ici.
  const resultat = await executeur.query<LigneCompte>(
    `${SELECT_COMPTE} WHERE lower(u.email) = lower($1) GROUP BY u.id`,
    [email],
  );
  return versCompte(resultat.rows[0]);
}

export async function trouverParId(executeur: Executeur, id: number): Promise<Compte | null> {
  const resultat = await executeur.query<LigneCompte>(
    `${SELECT_COMPTE} WHERE u.id = $1 GROUP BY u.id`,
    [id],
  );
  return versCompte(resultat.rows[0]);
}

function versCompte(ligne: LigneCompte | undefined): Compte | null {
  if (ligne === undefined) return null;
  return {
    id: ligne.id,
    nom: ligne.nom,
    email: ligne.email,
    motDePasseHash: ligne.mot_de_passe_hash,
    statut: ligne.statut,
    roles: ligne.roles,
  };
}

export interface NouvelUtilisateur {
  nom: string;
  email: string;
  motDePasseHash: string;
  statut: StatutCompte;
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
      `INSERT INTO utilisateurs (nom, email, mot_de_passe_hash, statut)
       VALUES ($1, $2, $3, $4) RETURNING id`,
      [utilisateur.nom, utilisateur.email, utilisateur.motDePasseHash, utilisateur.statut],
    );
    return uneLigne(resultat).id;
  } catch (erreur) {
    if (estViolationUnicite(erreur, 'uq_utilisateurs_email')) {
      throw new ErreurMetier('CONFLIT', '409', 'Un compte existe déjà avec cet e-mail.', 'email');
    }
    throw erreur;
  }
}

export async function enregistrerMotDePasse(
  client: PoolClient,
  id: number,
  motDePasseHash: string,
): Promise<void> {
  await client.query('UPDATE utilisateurs SET mot_de_passe_hash = $2 WHERE id = $1', [
    id,
    motDePasseHash,
  ]);
}
