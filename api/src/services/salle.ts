// Actions sur la salle et les boîtes : chacune dans une transaction, historique compris (R10).
import type { Boite, Page, RackDetail, RackResume } from '@ged/commun';
import type { Pool } from 'pg';
import { ErreurMetier } from '../domaine/erreurs.js';
import {
  changerEmplacement,
  creerBoite as insererBoite,
  lireBoites,
  trouverBoite,
  verrouillerBoite,
  type NouvelleBoite,
} from '../donnees/boites.js';
import { ajouterHistorique } from '../donnees/historique.js';
import {
  creerRack as insererRack,
  lireRack,
  lireRacks,
  type NouveauRack,
} from '../donnees/racks.js';
import { enTransaction } from '../donnees/transaction.js';

interface Pagination {
  page: number;
  limite: number;
}

export async function creerRack(pool: Pool, acteurId: number, rack: NouveauRack): Promise<number> {
  return enTransaction(pool, async (client) => {
    const id = await insererRack(client, rack);
    await ajouterHistorique(client, {
      acteurId,
      action: 'CREER_RACK',
      objetType: 'RACK',
      objetId: id,
      details: { ...rack },
    });
    return id;
  });
}

export async function listerRacks(
  pool: Pool,
  { page, limite }: Pagination,
): Promise<Page<RackResume>> {
  const { racks, total } = await lireRacks(pool, { page, limite });
  return { elements: racks, page, limite, total };
}

export async function lireUnRack(pool: Pool, id: number): Promise<RackDetail> {
  const rack = await lireRack(pool, id);
  if (rack === null) throw new ErreurMetier('INTROUVABLE', '404', 'Rack introuvable.');
  return rack;
}

export async function creerBoite(
  pool: Pool,
  acteurId: number,
  boite: NouvelleBoite,
): Promise<number> {
  return enTransaction(pool, async (client) => {
    const id = await insererBoite(client, boite);
    const creee = await trouverBoite(client, id);
    await ajouterHistorique(client, {
      acteurId,
      action: 'CREER_BOITE',
      objetType: 'BOITE',
      objetId: id,
      details: { code: boite.code, emplacement: creee?.emplacement?.code ?? null },
    });
    return id;
  });
}

export async function listerBoites(
  pool: Pool,
  { page, limite, aRanger }: Pagination & { aRanger: boolean },
): Promise<Page<Boite>> {
  const { boites, total } = await lireBoites(pool, { page, limite, aRanger });
  return { elements: boites, page, limite, total };
}

// Range, déplace ou retire une boîte (emplacementId à null). R1 est garantie par la base.
export async function deplacerBoite(
  pool: Pool,
  acteurId: number,
  boiteId: number,
  emplacementId: number | null,
): Promise<void> {
  await enTransaction(pool, async (client) => {
    if (!(await verrouillerBoite(client, boiteId))) {
      throw new ErreurMetier('INTROUVABLE', '404', 'Boîte introuvable.');
    }
    const avant = await trouverBoite(client, boiteId);
    // Déjà à cet endroit : rien ne change, donc rien à inscrire dans l'historique.
    if ((avant?.emplacement?.id ?? null) === emplacementId) return;
    await changerEmplacement(client, boiteId, emplacementId);
    const apres = await trouverBoite(client, boiteId);
    await ajouterHistorique(client, {
      acteurId,
      action: 'DEPLACER_BOITE',
      objetType: 'BOITE',
      objetId: boiteId,
      details: { depuis: avant?.emplacement?.code ?? null, vers: apres?.emplacement?.code ?? null },
    });
  });
}
