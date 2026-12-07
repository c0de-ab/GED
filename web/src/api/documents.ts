// Appels des routes /api/documents : chercher, lire une fiche, enregistrer avec son PDF.
import type { DocumentDetail, DocumentResume, Page, ReponseCreation } from '@ged/commun';
import { envoyer, lireJson } from './client';

// Les critères de la page Recherche portent les noms de ceux de l'API : recherche, type,
// client, annee, boite, confidentiel, page. L'adresse de la page les transmet tels quels.
export async function chercherDocuments(criteres: URLSearchParams): Promise<Page<DocumentResume>> {
  const requete = criteres.toString();
  return lireJson(
    await envoyer('GET', requete === '' ? '/api/documents' : `/api/documents?${requete}`),
  );
}

export async function lireDocument(id: number): Promise<DocumentDetail> {
  return lireJson(await envoyer('GET', `/api/documents/${String(id)}`));
}

export async function proposerClients(debut: string): Promise<string[]> {
  const parametres = new URLSearchParams({ debut });
  return lireJson(await envoyer('GET', `/api/documents/clients?${parametres.toString()}`));
}

export async function enregistrerDocument(formulaire: FormData): Promise<ReponseCreation> {
  return lireJson(await envoyer('POST', '/api/documents', formulaire));
}

// Le PDF s'ouvre dans un nouvel onglet, par un lien : le navigateur l'affiche lui-même.
export function adresseDuPdf(id: number): string {
  return `/api/documents/${String(id)}/pdf`;
}
