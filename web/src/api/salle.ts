// Appels des routes /api/racks et /api/boites : la salle et les boîtes.
import type { Boite, Page, RackDetail, RackResume, ReponseCreation } from '@ged/commun';
import { envoyer, lireJson } from './client';

export async function lireRacks(
  page: number,
  { limite }: { limite?: number } = {},
): Promise<Page<RackResume>> {
  const parametres = new URLSearchParams({ page: String(page) });
  if (limite !== undefined) parametres.set('limite', String(limite));
  return lireJson(await envoyer('GET', `/api/racks?${parametres.toString()}`));
}

export async function lireRack(id: number): Promise<RackDetail> {
  return lireJson(await envoyer('GET', `/api/racks/${String(id)}`));
}

export async function creerRack(rack: {
  code: string;
  nbNiveaux: number;
  emplacementsParNiveau: number;
}): Promise<ReponseCreation> {
  return lireJson(await envoyer('POST', '/api/racks', rack));
}

export async function lireBoites(
  page: number,
  { aRanger, limite }: { aRanger?: boolean; limite?: number } = {},
): Promise<Page<Boite>> {
  const parametres = new URLSearchParams({ page: String(page) });
  if (aRanger === true) parametres.set('aRanger', 'true');
  if (limite !== undefined) parametres.set('limite', String(limite));
  return lireJson(await envoyer('GET', `/api/boites?${parametres.toString()}`));
}

export async function creerBoite(boite: {
  code: string;
  intitule: string;
  emplacementId: number | null;
}): Promise<ReponseCreation> {
  return lireJson(await envoyer('POST', '/api/boites', boite));
}

// emplacementId à null : la boîte est retirée de son emplacement, « à ranger ».
export async function deplacerBoite(id: number, emplacementId: number | null): Promise<void> {
  await envoyer('PATCH', `/api/boites/${String(id)}/emplacement`, { emplacementId });
}
