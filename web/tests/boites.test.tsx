// Écran des boîtes : à ranger d'abord, création, rangement sur un emplacement libre, refus R1.
import type { Boite, Page, RackDetail, RackResume } from '@ged/commun';
import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { afficher, utilisateurDeTest } from './afficher';
import { simulerApi, type ReponsePrevue } from './fauxServeur';
import { ARCHIVISTE } from './salle.test';

const A_RANGER: Boite = {
  id: 1,
  code: 'B-0001',
  intitule: 'Contrats 2026',
  emplacement: null,
  nbDocuments: 0,
};
const RANGEE: Boite = {
  id: 2,
  code: 'B-0042',
  intitule: 'Avenants',
  emplacement: { id: 11, code: 'R1-N1-E1' },
  nbDocuments: 3,
};

const RACKS: Page<RackResume> = {
  elements: [
    { id: 1, code: 'R1', nbNiveaux: 1, emplacementsParNiveau: 2, nbEmplacements: 2, nbOccupes: 1 },
  ],
  page: 1,
  limite: 50,
  total: 1,
};
const R1: RackDetail = {
  id: 1,
  code: 'R1',
  nbNiveaux: 1,
  emplacementsParNiveau: 2,
  emplacements: [
    { id: 11, code: 'R1-N1-E1', niveau: 1, numero: 1, boite: { id: 2, code: 'B-0042' } },
    { id: 12, code: 'R1-N1-E2', niveau: 1, numero: 2, boite: null },
  ],
};

function pageDeBoites(elements: Boite[]): ReponsePrevue {
  const corps: Page<Boite> = { elements, page: 1, limite: 50, total: elements.length };
  return { statut: 200, corps };
}

async function ouvrirBoites(routes: Record<string, ReponsePrevue | ReponsePrevue[]>) {
  const appels = simulerApi({
    'GET /api/auth/moi': { statut: 200, corps: ARCHIVISTE },
    'GET /api/racks?page=1': { statut: 200, corps: RACKS },
    'GET /api/racks/1': { statut: 200, corps: R1 },
    ...routes,
  });
  afficher('/boites');
  await screen.findByRole('cell', { name: 'B-0001' });
  return { appels, utilisateur: utilisateurDeTest() };
}

describe('boîtes', () => {
  it('signale les boîtes à ranger et propose l’action qui leur convient', async () => {
    await ouvrirBoites({ 'GET /api/boites?page=1': pageDeBoites([A_RANGER, RANGEE]) });

    expect(screen.getByText('À ranger')).toBeDefined();
    expect(screen.getByRole('button', { name: 'Ranger : boîte B-0001' })).toBeDefined();
    expect(screen.getByRole('button', { name: 'Déplacer : boîte B-0042' })).toBeDefined();
  });

  it('range une boîte sur un emplacement libre, en ne proposant que ceux-là', async () => {
    const { appels, utilisateur } = await ouvrirBoites({
      'GET /api/boites?page=1': [
        pageDeBoites([A_RANGER]),
        pageDeBoites([{ ...A_RANGER, emplacement: { id: 12, code: 'R1-N1-E2' } }]),
      ],
      'PATCH /api/boites/1/emplacement': { statut: 204 },
    });

    await utilisateur.click(screen.getByRole('button', { name: 'Ranger : boîte B-0001' }));
    await utilisateur.selectOptions(screen.getByLabelText('Rack'), 'Rack R1');
    const emplacements = await screen.findByLabelText('Emplacement libre');
    expect(within(emplacements).queryByRole('option', { name: 'R1-N1-E1' })).toBeNull();
    await utilisateur.selectOptions(emplacements, 'R1-N1-E2');
    await utilisateur.click(screen.getByRole('button', { name: 'Ranger' }));

    expect(await screen.findByText('Boîte B-0001 rangée.')).toBeDefined();
    expect(
      appels.find((appel) => appel.route === 'PATCH /api/boites/1/emplacement')?.corps,
    ).toEqual({
      emplacementId: 12,
    });
  });

  it('refuse un rack choisi sans emplacement, avant tout envoi', async () => {
    const { appels, utilisateur } = await ouvrirBoites({
      'GET /api/boites?page=1': pageDeBoites([A_RANGER]),
    });

    await utilisateur.click(screen.getByRole('button', { name: 'Ranger : boîte B-0001' }));
    await utilisateur.selectOptions(screen.getByLabelText('Rack'), 'Rack R1');
    await screen.findByLabelText('Emplacement libre');
    await utilisateur.click(screen.getByRole('button', { name: 'Ranger' }));

    expect(screen.getByText('Choisissez un emplacement libre, ou aucun rack.')).toBeDefined();
    expect(appels.map((appel) => appel.route)).not.toContain('PATCH /api/boites/1/emplacement');
  });

  it('affiche le refus R1 et relit la liste', async () => {
    const message = 'Cet emplacement contient déjà une boîte.';
    const { appels, utilisateur } = await ouvrirBoites({
      'GET /api/boites?page=1': pageDeBoites([A_RANGER]),
      'PATCH /api/boites/1/emplacement': {
        statut: 409,
        corps: { erreurs: [{ code: 'R1', champ: 'emplacementId', message }] },
      },
    });

    await utilisateur.click(screen.getByRole('button', { name: 'Ranger : boîte B-0001' }));
    await utilisateur.selectOptions(screen.getByLabelText('Rack'), 'Rack R1');
    await utilisateur.selectOptions(await screen.findByLabelText('Emplacement libre'), 'R1-N1-E2');
    await utilisateur.click(screen.getByRole('button', { name: 'Ranger' }));

    expect(await screen.findByText(message)).toBeDefined();
    expect(appels.filter((appel) => appel.route === 'GET /api/boites?page=1')).toHaveLength(2);
  });

  it('crée une boîte à ranger plus tard', async () => {
    const { appels, utilisateur } = await ouvrirBoites({
      'GET /api/boites?page=1': pageDeBoites([A_RANGER]),
      'POST /api/boites': { statut: 201, corps: { id: 3 } },
    });

    await utilisateur.click(screen.getByRole('button', { name: 'Créer une boîte' }));
    await utilisateur.type(screen.getByLabelText('Référence'), 'b-0003');
    await utilisateur.type(screen.getByLabelText('Libellé'), 'Bons de commande');
    await utilisateur.click(screen.getByRole('button', { name: 'Créer la boîte' }));

    expect(await screen.findByText('Boîte B-0003 créée.')).toBeDefined();
    expect(appels.find((appel) => appel.route === 'POST /api/boites')?.corps).toEqual({
      code: 'b-0003',
      intitule: 'Bons de commande',
      emplacementId: null,
    });
  });
});

describe('ajouter un document à une boîte', () => {
  const PDF = new File(['%PDF-1.7 %%EOF'], 'contrat.pdf', { type: 'application/pdf' });

  async function remplir(utilisateur: ReturnType<typeof utilisateurDeTest>, fichier: File) {
    await utilisateur.click(
      screen.getByRole('button', { name: 'Ajouter un document : boîte B-0042' }),
    );
    await utilisateur.type(screen.getByLabelText('Titre du document'), 'Avenant Sahel');
    await utilisateur.selectOptions(screen.getByLabelText('Type'), 'Avenant');
    await utilisateur.type(screen.getByLabelText('Date du document'), '2026-04-02');
    await utilisateur.type(screen.getByLabelText('Client'), 'Banque Sahel');
    await utilisateur.click(screen.getByLabelText('Document confidentiel'));
    await utilisateur.upload(screen.getByLabelText('Fichier scanné'), fichier);
    await utilisateur.click(screen.getByRole('button', { name: 'Enregistrer le document' }));
  }

  it('montre le nombre de documents, qui mène à leur recherche', async () => {
    await ouvrirBoites({ 'GET /api/boites?page=1': pageDeBoites([A_RANGER, RANGEE]) });

    const lien = screen.getByRole('link', { name: '3 documents : boîte B-0042' });

    expect(lien.getAttribute('href')).toBe('/recherche?boite=2');
  });

  it('envoie la fiche et le PDF, dans la boîte choisie, puis relit la liste', async () => {
    const { appels, utilisateur } = await ouvrirBoites({
      'GET /api/boites?page=1': pageDeBoites([A_RANGER, RANGEE]),
      'POST /api/documents': { statut: 201, corps: { id: 7 } },
    });

    await remplir(utilisateur, PDF);

    expect(
      await screen.findByText('Document « Avenant Sahel » enregistré dans la boîte B-0042.'),
    ).toBeDefined();
    const envoye = appels.find((appel) => appel.route === 'POST /api/documents')?.corps;
    expect(envoye).toMatchObject({
      titre: 'Avenant Sahel',
      type: 'AVENANT',
      dateDocument: '2026-04-02',
      client: 'Banque Sahel',
      confidentiel: 'true',
      boiteId: '2',
    });
    expect(envoye).toHaveProperty('pdf', PDF);
    expect(appels.filter((appel) => appel.route === 'GET /api/boites?page=1')).toHaveLength(2);
  });

  it('refuse un faux PDF avant tout envoi', async () => {
    const { appels, utilisateur } = await ouvrirBoites({
      'GET /api/boites?page=1': pageDeBoites([A_RANGER, RANGEE]),
    });

    await remplir(utilisateur, new File(['<html>'], 'faux.pdf', { type: 'application/pdf' }));

    expect(await screen.findByText("Ce fichier n'est pas un PDF.")).toBeDefined();
    expect(appels.map((appel) => appel.route)).not.toContain('POST /api/documents');
  });

  it('montre sous son champ l’erreur renvoyée par l’API', async () => {
    const message = 'La date est au format AAAA-MM-JJ.';
    const { utilisateur } = await ouvrirBoites({
      'GET /api/boites?page=1': pageDeBoites([A_RANGER, RANGEE]),
      'POST /api/documents': {
        statut: 400,
        corps: { erreurs: [{ code: '400', champ: 'dateDocument', message }] },
      },
    });

    await remplir(utilisateur, PDF);

    expect((await screen.findByText(message)).id).toBe('dateDocument-erreur');
  });
});
