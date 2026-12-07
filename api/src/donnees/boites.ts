// SQL de la table boites ; R1 y est garantie par la contrainte uq_boite_par_emplacement.
import type { Boite } from '@ged/commun';
import type { PoolClient } from 'pg';
import { ErreurMetier } from '../domaine/erreurs.js';
import { codeEmplacement } from '../domaine/salle.js';
import { estViolation, uneLigne, type Executeur } from './outilsPg.js';

export interface NouvelleBoite {
  code: string;
  intitule: string;
  emplacementId: number | null;
}

// Les erreurs de la base, traduites en refus métier : les routes ne voient jamais PostgreSQL.
function traduire(erreur: unknown): never {
  if (estViolation(erreur, 'uq_boite_par_emplacement')) {
    // R1 : la contrainte a refusé une deuxième boîte sur cet emplacement, même au même instant.
    throw new ErreurMetier(
      'CONFLIT',
      'R1',
      'Cet emplacement contient déjà une boîte.',
      'emplacementId',
    );
  }
  if (estViolation(erreur, 'uq_boites_code')) {
    throw new ErreurMetier('CONFLIT', '409', 'Une boîte porte déjà cette référence.', 'code');
  }
  if (estViolation(erreur, 'fk_boites_emplacement')) {
    throw new ErreurMetier('INVALIDE', '422', "Cet emplacement n'existe pas.", 'emplacementId');
  }
  throw erreur;
}

export async function creerBoite(client: PoolClient, boite: NouvelleBoite): Promise<number> {
  try {
    const resultat = await client.query<{ id: number }>(
      'INSERT INTO boites (code, intitule, emplacement_id) VALUES ($1, $2, $3) RETURNING id',
      [boite.code, boite.intitule, boite.emplacementId],
    );
    return uneLigne(resultat).id;
  } catch (erreur) {
    return traduire(erreur);
  }
}

// emplacementId à null : la boîte est retirée de son emplacement, « à ranger ».
export async function changerEmplacement(
  client: PoolClient,
  id: number,
  emplacementId: number | null,
): Promise<void> {
  try {
    await client.query('UPDATE boites SET emplacement_id = $2 WHERE id = $1', [id, emplacementId]);
  } catch (erreur) {
    traduire(erreur);
  }
}

// Verrouille la ligne jusqu'à la fin de la transaction : deux déplacements de la même boîte
// passent l'un après l'autre, et l'historique enregistre le vrai emplacement de départ.
export async function verrouillerBoite(client: PoolClient, id: number): Promise<boolean> {
  const resultat = await client.query('SELECT 1 FROM boites WHERE id = $1 FOR UPDATE', [id]);
  return resultat.rowCount === 1;
}

interface LigneBoite {
  id: number;
  code: string;
  intitule: string;
  emplacement_id: number | null;
  rack_code: string | null;
  niveau: number | null;
  numero: number | null;
  nb_documents: number;
}

const SELECT_BOITE = `
  SELECT b.id, b.code, b.intitule, e.id AS emplacement_id, r.code AS rack_code, e.niveau, e.numero,
         (SELECT count(*)::int FROM documents d WHERE d.boite_id = b.id) AS nb_documents
    FROM boites b
    LEFT JOIN emplacements e ON e.id = b.emplacement_id
    LEFT JOIN racks r ON r.id = e.rack_id`;

function versBoite({
  id,
  code,
  intitule,
  emplacement_id,
  rack_code,
  niveau,
  numero,
  nb_documents,
}: LigneBoite): Boite {
  const range = emplacement_id !== null && rack_code !== null && niveau !== null && numero !== null;
  return {
    id,
    code,
    intitule,
    emplacement: range
      ? { id: emplacement_id, code: codeEmplacement(rack_code, niveau, numero) }
      : null,
    nbDocuments: nb_documents,
  };
}

export async function trouverBoite(executeur: Executeur, id: number): Promise<Boite | null> {
  const resultat = await executeur.query<LigneBoite>(`${SELECT_BOITE} WHERE b.id = $1`, [id]);
  const ligne = resultat.rows[0];
  return ligne === undefined ? null : versBoite(ligne);
}

// Les boîtes « à ranger » en premier : c'est le travail de l'archiviste qui attend. aRanger
// ne garde qu'elles, ce qui donne leur nombre.
export async function lireBoites(
  executeur: Executeur,
  { page, limite, aRanger }: { page: number; limite: number; aRanger: boolean },
): Promise<{ boites: Boite[]; total: number }> {
  const [lignes, compte] = await Promise.all([
    executeur.query<LigneBoite>(
      `${SELECT_BOITE}
        WHERE NOT $3 OR b.emplacement_id IS NULL
        ORDER BY (b.emplacement_id IS NULL) DESC, b.code COLLATE tri_naturel, b.id
        LIMIT $1 OFFSET $2`,
      [limite, (page - 1) * limite, aRanger],
    ),
    executeur.query<{ total: number }>(
      'SELECT count(*)::int AS total FROM boites WHERE NOT $1 OR emplacement_id IS NULL',
      [aRanger],
    ),
  ]);
  return { boites: lignes.rows.map(versBoite), total: uneLigne(compte).total };
}
