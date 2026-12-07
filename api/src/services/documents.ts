// Actions sur les documents : enregistrer une fiche avec son PDF, la lire, chercher, ouvrir le PDF.
import type { DocumentDetail, DocumentResume, Page } from '@ged/commun';
import type { Pool } from 'pg';
import type { Role } from '../domaine/comptes.js';
import { estUnPdf } from '../domaine/documents.js';
import { ErreurMetier } from '../domaine/erreurs.js';
import {
  creerDocument,
  lireDocument,
  lireNomDuPdf,
  rechercherDocuments,
  suggererClients,
  type Filtres,
  type NouveauDocument,
} from '../donnees/documents.js';
import { enregistrerFichier, supprimerFichier } from '../donnees/fichiers.js';
import { ajouterHistorique } from '../donnees/historique.js';
import { enTransaction } from '../donnees/transaction.js';

export async function enregistrerDocument(
  pool: Pool,
  { acteurId, dossierPdf }: { acteurId: number; dossierPdf: string },
  fiche: Omit<NouveauDocument, 'fichierPdf'>,
  pdf: Uint8Array,
): Promise<number> {
  if (!estUnPdf(pdf)) {
    throw new ErreurMetier('INVALIDE', '422', "Ce fichier n'est pas un PDF.", 'pdf');
  }
  const fichierPdf = await enregistrerFichier(dossierPdf, pdf);
  try {
    return await enTransaction(pool, async (client) => {
      const id = await creerDocument(client, { ...fiche, fichierPdf });
      await ajouterHistorique(client, {
        acteurId,
        action: 'CREER_DOCUMENT',
        objetType: 'DOCUMENT',
        objetId: id,
        details: { titre: fiche.titre, boiteId: fiche.boiteId, confidentiel: fiche.confidentiel },
      });
      return id;
    });
  } catch (erreur) {
    // La fiche n'existe pas : son fichier non plus, aucun PDF orphelin sur le disque. Si la
    // suppression échoue aussi, elle va au journal : la réponse garde la cause d'origine.
    await supprimerFichier(dossierPdf, fichierPdf).catch((echec: unknown) => {
      console.error(echec);
    });
    throw erreur;
  }
}

export async function lireUnDocument(
  pool: Pool,
  id: number,
  roles: readonly Role[],
): Promise<DocumentDetail> {
  const document = await lireDocument(pool, id, roles);
  if (document === null) throw new ErreurMetier('INTROUVABLE', '404', 'Document introuvable.');
  return document;
}

// R9 : hors des droits, la réponse est la même que pour un document qui n'existe pas.
export async function trouverLePdf(
  pool: Pool,
  id: number,
  roles: readonly Role[],
): Promise<{ fichierPdf: string; titre: string }> {
  const pdf = await lireNomDuPdf(pool, id, roles);
  if (pdf === null) throw new ErreurMetier('INTROUVABLE', '404', 'Document introuvable.');
  return pdf;
}

export async function chercherDocuments(
  pool: Pool,
  filtres: Filtres,
  { page, limite }: { page: number; limite: number },
): Promise<Page<DocumentResume>> {
  const { documents, total } = await rechercherDocuments(pool, filtres, { page, limite });
  return { elements: documents, page, limite, total };
}

export function proposerClients(pool: Pool, debut: string): Promise<string[]> {
  return suggererClients(pool, debut);
}
