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

export interface PageDeComptes {
  comptes: Compte[];
  total: number;
}

// statut filtre la liste quand il est donné. statutEnTete passe en premier (les comptes à
// activer), puis l'ordre alphabétique français : Élodie avant Zoé, sans tenir compte des majuscules.
export async function lireComptes(
  executeur: Executeur,
  {
    page,
    limite,
    statut,
    statutEnTete,
  }: { page: number; limite: number; statut: StatutCompte | undefined; statutEnTete: StatutCompte },
): Promise<PageDeComptes> {
  const filtre = statut ?? null;
  const [lignes, compte] = await Promise.all([
    executeur.query<LigneCompte>(
      `${SELECT_COMPTE} WHERE ($4::text IS NULL OR u.statut = $4) GROUP BY u.id
        ORDER BY (u.statut = $1) DESC, u.nom COLLATE "fr-x-icu", u.id LIMIT $2 OFFSET $3`,
      [statutEnTete, limite, (page - 1) * limite, filtre],
    ),
    executeur.query<{ total: number }>(
      'SELECT count(*)::int AS total FROM utilisateurs WHERE ($1::text IS NULL OR statut = $1)',
      [filtre],
    ),
  ]);
  return {
    comptes: lignes.rows.map((ligne) => versCompteTrouve(ligne)),
    total: uneLigne(compte).total,
  };
}

// R7 appliquée aux comptes : 0 ligne modifiée = quelqu'un a changé le statut entre-temps.
export async function changerStatut(
  client: PoolClient,
  id: number,
  depuis: StatutCompte,
  vers: StatutCompte,
): Promise<boolean> {
  const resultat = await client.query(
    'UPDATE utilisateurs SET statut = $3 WHERE id = $1 AND statut = $2',
    [id, depuis, vers],
  );
  return resultat.rowCount === 1;
}

function versCompte(ligne: LigneCompte | undefined): Compte | null {
  return ligne === undefined ? null : versCompteTrouve(ligne);
}

function versCompteTrouve(ligne: LigneCompte): Compte {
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
  await ajouterRoles(client, id, utilisateur.roles);
  return id;
}

export async function remplacerRoles(
  client: PoolClient,
  id: number,
  roles: readonly Role[],
): Promise<void> {
  await client.query('DELETE FROM utilisateur_roles WHERE utilisateur_id = $1', [id]);
  await ajouterRoles(client, id, roles);
}

async function ajouterRoles(client: PoolClient, id: number, roles: readonly Role[]): Promise<void> {
  // unnest insère toutes les lignes de rôles en une requête, quel que soit leur nombre.
  await client.query(
    'INSERT INTO utilisateur_roles (utilisateur_id, role) SELECT $1, unnest($2::text[])',
    [id, roles],
  );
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
