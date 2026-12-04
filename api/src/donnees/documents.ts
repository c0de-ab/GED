// SQL de la table documents. R9 se garantit ici, dans le WHERE : un PDF confidentiel n'est lu
// que par les rôles qui y ont droit.
import type { DocumentDetail, DocumentResume } from '@ged/commun';
import type { PoolClient } from 'pg';
import type { Role } from '../domaine/comptes.js';
import { ROLES_LECTEURS_CONFIDENTIEL, type TypeDocument } from '../domaine/documents.js';
import { ErreurMetier } from '../domaine/erreurs.js';
import { codeEmplacement } from '../domaine/salle.js';
import { estViolation, uneLigne, type Executeur } from './outilsPg.js';

export interface NouveauDocument {
  titre: string;
  type: TypeDocument;
  dateDocument: string;
  client: string;
  confidentiel: boolean;
  boiteId: number;
  fichierPdf: string;
}

export async function creerDocument(
  client: PoolClient,
  document: NouveauDocument,
): Promise<number> {
  try {
    const resultat = await client.query<{ id: number }>(
      `INSERT INTO documents (titre, type, date_document, client, confidentiel, boite_id, fichier_pdf)
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id`,
      [
        document.titre,
        document.type,
        document.dateDocument,
        document.client,
        document.confidentiel,
        document.boiteId,
        document.fichierPdf,
      ],
    );
    return uneLigne(resultat).id;
  } catch (erreur) {
    if (estViolation(erreur, 'fk_documents_boite')) {
      throw new ErreurMetier('INVALIDE', '422', "Cette boîte n'existe pas.", 'boiteId');
    }
    throw erreur;
  }
}

// R9 en une condition SQL, la même pour la fiche et pour le PDF : $2 est la liste des rôles de
// la personne connectée, $3 celle des rôles qui lisent tout PDF confidentiel.
const PDF_LISIBLE = '(NOT d.confidentiel OR $2::text[] && $3::text[])';

// Un document avec sa boîte et, si elle est rangée, son emplacement.
const COLONNES_DOCUMENT = `
  d.id, d.titre, d.type, to_char(d.date_document, 'YYYY-MM-DD') AS date_document, d.client,
  d.confidentiel, b.id AS boite_id, b.code AS boite_code,
  e.id AS emplacement_id, r.code AS rack_code, e.niveau, e.numero`;

const TABLES_DOCUMENT = `
    FROM documents d
    JOIN boites b ON b.id = d.boite_id
    LEFT JOIN emplacements e ON e.id = b.emplacement_id
    LEFT JOIN racks r ON r.id = e.rack_id`;

interface LigneDocument {
  id: number;
  titre: string;
  type: TypeDocument;
  date_document: string;
  client: string;
  confidentiel: boolean;
  boite_id: number;
  boite_code: string;
  emplacement_id: number | null;
  rack_code: string | null;
  niveau: number | null;
  numero: number | null;
}

function versResume(ligne: LigneDocument): DocumentResume {
  const { emplacement_id, rack_code, niveau, numero } = ligne;
  const range = emplacement_id !== null && rack_code !== null && niveau !== null && numero !== null;
  return {
    id: ligne.id,
    titre: ligne.titre,
    type: ligne.type,
    dateDocument: ligne.date_document,
    client: ligne.client,
    confidentiel: ligne.confidentiel,
    boite: { id: ligne.boite_id, code: ligne.boite_code },
    emplacement: range
      ? { id: emplacement_id, code: codeEmplacement(rack_code, niveau, numero) }
      : null,
  };
}

export async function lireDocument(
  executeur: Executeur,
  id: number,
  roles: readonly Role[],
): Promise<DocumentDetail | null> {
  const resultat = await executeur.query<LigneDocument & { pdf_lisible: boolean }>(
    `SELECT ${COLONNES_DOCUMENT}, ${PDF_LISIBLE} AS pdf_lisible ${TABLES_DOCUMENT} WHERE d.id = $1`,
    [id, roles, ROLES_LECTEURS_CONFIDENTIEL],
  );
  const ligne = resultat.rows[0];
  return ligne === undefined ? null : { ...versResume(ligne), pdfLisible: ligne.pdf_lisible };
}

// null : le document n'existe pas, ou son PDF est hors des droits (R9) ; les deux répondent 404.
export async function lireNomDuPdf(
  executeur: Executeur,
  id: number,
  roles: readonly Role[],
): Promise<{ fichierPdf: string; titre: string } | null> {
  const resultat = await executeur.query<{ fichier_pdf: string; titre: string }>(
    `SELECT d.fichier_pdf, d.titre FROM documents d WHERE d.id = $1 AND ${PDF_LISIBLE}`,
    [id, roles, ROLES_LECTEURS_CONFIDENTIEL],
  );
  const ligne = resultat.rows[0];
  return ligne === undefined ? null : { fichierPdf: ligne.fichier_pdf, titre: ligne.titre };
}

export interface Filtres {
  recherche: string | undefined;
  type: TypeDocument | undefined;
  client: string | undefined;
  annee: number | undefined;
  boiteId: number | undefined;
  confidentiel: boolean | undefined;
}

// Dans un motif ILIKE, % et _ sont des jokers, que la barre oblique inverse échappe : le texte
// saisi est cherché tel quel, « 100 % » ne doit pas tout trouver.
function motifLitteral(texte: string): string {
  return texte.replace(/[\\%_]/g, (caractere) => `\\${caractere}`);
}

// Chaque filtre absent vaut NULL et ne retient rien ; unaccent et ILIKE ignorent accents et
// majuscules. Le texte cherché est un paramètre : aucun caractère n'est inséré dans la requête.
const CONDITIONS = `
  WHERE ($1::text IS NULL OR unaccent(d.titre || ' ' || d.client) ILIKE '%' || unaccent($1) || '%')
    AND ($2::text IS NULL OR d.type = $2)
    AND ($3::text IS NULL OR unaccent(d.client) ILIKE unaccent($3))
    AND ($4::int IS NULL OR extract(year FROM d.date_document) = $4)
    AND ($5::bigint IS NULL OR d.boite_id = $5)
    AND ($6::boolean IS NULL OR d.confidentiel = $6)`;

export async function rechercherDocuments(
  executeur: Executeur,
  filtres: Filtres,
  { page, limite }: { page: number; limite: number },
): Promise<{ documents: DocumentResume[]; total: number }> {
  const parametres = [
    filtres.recherche === undefined ? null : motifLitteral(filtres.recherche),
    filtres.type ?? null,
    filtres.client === undefined ? null : motifLitteral(filtres.client),
    filtres.annee ?? null,
    filtres.boiteId ?? null,
    filtres.confidentiel ?? null,
  ];
  const [lignes, compte] = await Promise.all([
    executeur.query<LigneDocument>(
      `SELECT ${COLONNES_DOCUMENT} ${TABLES_DOCUMENT} ${CONDITIONS}
        ORDER BY d.date_document DESC, d.titre COLLATE tri_naturel, d.id
        LIMIT $7 OFFSET $8`,
      [...parametres, limite, (page - 1) * limite],
    ),
    executeur.query<{ total: number }>(
      `SELECT count(*)::int AS total FROM documents d ${CONDITIONS}`,
      parametres,
    ),
  ]);
  return { documents: lignes.rows.map(versResume), total: uneLigne(compte).total };
}

// Les clients déjà saisis qui commencent par ce début : des suggestions, pas une liste fermée.
export async function suggererClients(executeur: Executeur, debut: string): Promise<string[]> {
  const resultat = await executeur.query<{ client: string }>(
    `SELECT client FROM documents
      WHERE unaccent(client) ILIKE unaccent($1) || '%'
      GROUP BY client
      ORDER BY client COLLATE tri_naturel LIMIT 10`,
    [motifLitteral(debut)],
  );
  return resultat.rows.map((ligne) => ligne.client);
}
