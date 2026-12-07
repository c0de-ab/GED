// SQL des tables racks et emplacements : un rack se crée toujours avec tous ses emplacements.
import type { EmplacementDuRack, RackDetail, RackResume } from '@ged/commun';
import type { PoolClient } from 'pg';
import { ErreurMetier } from '../domaine/erreurs.js';
import { codeEmplacement } from '../domaine/salle.js';
import { estViolation, uneLigne, type Executeur } from './outilsPg.js';

export interface NouveauRack {
  code: string;
  nbNiveaux: number;
  emplacementsParNiveau: number;
}

export async function creerRack(client: PoolClient, rack: NouveauRack): Promise<number> {
  const id = await insererRack(client, rack);
  // Le produit des deux séries donne chaque couple (niveau, numéro) en une seule requête.
  await client.query(
    `INSERT INTO emplacements (rack_id, niveau, numero)
     SELECT $1, niveau, numero FROM generate_series(1, $2) niveau, generate_series(1, $3) numero`,
    [id, rack.nbNiveaux, rack.emplacementsParNiveau],
  );
  return id;
}

async function insererRack(client: PoolClient, rack: NouveauRack): Promise<number> {
  try {
    const resultat = await client.query<{ id: number }>(
      `INSERT INTO racks (code, nb_niveaux, emplacements_par_niveau) VALUES ($1, $2, $3) RETURNING id`,
      [rack.code, rack.nbNiveaux, rack.emplacementsParNiveau],
    );
    return uneLigne(resultat).id;
  } catch (erreur) {
    if (estViolation(erreur, 'uq_racks_code')) {
      throw new ErreurMetier('CONFLIT', '409', 'Un rack porte déjà ce code.', 'code');
    }
    throw erreur;
  }
}

interface LigneRack {
  id: number;
  code: string;
  nb_niveaux: number;
  emplacements_par_niveau: number;
  nb_emplacements: number;
  nb_occupes: number;
}

export async function lireRacks(
  executeur: Executeur,
  { page, limite }: { page: number; limite: number },
): Promise<{ racks: RackResume[]; total: number }> {
  const [lignes, compte] = await Promise.all([
    executeur.query<LigneRack>(
      `SELECT r.id, r.code, r.nb_niveaux, r.emplacements_par_niveau,
              count(e.id)::int AS nb_emplacements, count(b.id)::int AS nb_occupes
         FROM racks r
         JOIN emplacements e ON e.rack_id = r.id
         LEFT JOIN boites b ON b.emplacement_id = e.id
        GROUP BY r.id
        ORDER BY r.code COLLATE tri_naturel, r.id
        LIMIT $1 OFFSET $2`,
      [limite, (page - 1) * limite],
    ),
    executeur.query<{ total: number }>('SELECT count(*)::int AS total FROM racks'),
  ]);
  return {
    racks: lignes.rows.map((ligne) => ({
      id: ligne.id,
      code: ligne.code,
      nbNiveaux: ligne.nb_niveaux,
      emplacementsParNiveau: ligne.emplacements_par_niveau,
      nbEmplacements: ligne.nb_emplacements,
      nbOccupes: ligne.nb_occupes,
    })),
    total: uneLigne(compte).total,
  };
}

interface LigneEmplacement {
  id: number;
  niveau: number;
  numero: number;
  boite_id: number | null;
  boite_code: string | null;
}

export async function lireRack(executeur: Executeur, id: number): Promise<RackDetail | null> {
  const rack = await executeur.query<{
    code: string;
    nb_niveaux: number;
    emplacements_par_niveau: number;
  }>('SELECT code, nb_niveaux, emplacements_par_niveau FROM racks WHERE id = $1', [id]);
  const ligne = rack.rows[0];
  if (ligne === undefined) return null;
  const emplacements = await executeur.query<LigneEmplacement>(
    `SELECT e.id, e.niveau, e.numero, b.id AS boite_id, b.code AS boite_code
       FROM emplacements e LEFT JOIN boites b ON b.emplacement_id = e.id
      WHERE e.rack_id = $1
      ORDER BY e.niveau, e.numero`,
    [id],
  );
  return {
    id,
    code: ligne.code,
    nbNiveaux: ligne.nb_niveaux,
    emplacementsParNiveau: ligne.emplacements_par_niveau,
    emplacements: emplacements.rows.map((emplacement): EmplacementDuRack => ({
      id: emplacement.id,
      code: codeEmplacement(ligne.code, emplacement.niveau, emplacement.numero),
      niveau: emplacement.niveau,
      numero: emplacement.numero,
      boite:
        emplacement.boite_id === null || emplacement.boite_code === null
          ? null
          : { id: emplacement.boite_id, code: emplacement.boite_code },
    })),
  };
}
