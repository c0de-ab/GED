// Écrans de la salle : cartes des racks, création avec aperçu, grille d'un rack.
import type { Page, RackDetail, RackResume, UtilisateurConnecte } from '@ged/commun';
import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { afficher, utilisateurDeTest } from './afficher';
import { AWA, simulerApi, type ReponsePrevue } from './fauxServeur';

export const ARCHIVISTE: UtilisateurConnecte = {
  id: 5,
  nom: 'Fatou Sow',
  email: 'fatou@exemple.test',
  roles: ['ARCHIVISTE'],
};

const R1: RackResume = {
  id: 1,
  code: 'R1',
  nbNiveaux: 4,
  emplacementsParNiveau: 6,
  nbEmplacements: 24,
  nbOccupes: 18,
};

function pageDeRacks(elements: RackResume[]): ReponsePrevue {
  const corps: Page<RackResume> = { elements, page: 1, limite: 50, total: elements.length };
  return { statut: 200, corps };
}

describe('salle', () => {
  it('montre chaque rack avec son occupation', async () => {
    simulerApi({
      'GET /api/auth/moi': { statut: 200, corps: ARCHIVISTE },
      'GET /api/racks?page=1': pageDeRacks([R1]),
    });
    afficher('/salle');

    expect(await screen.findByRole('heading', { name: 'Rack R1' })).toBeDefined();
    expect(screen.getByText('18 / 24 occupés')).toBeDefined();
    expect(screen.getByRole('meter', { name: 'Occupation du rack R1' })).toHaveProperty(
      'ariaValueNow',
      '75',
    );
  });

  it('crée un rack, avec l’aperçu des emplacements, puis relit la salle', async () => {
    const appels = simulerApi({
      'GET /api/auth/moi': { statut: 200, corps: ARCHIVISTE },
      'GET /api/racks?page=1': [pageDeRacks([]), pageDeRacks([R1])],
      'POST /api/racks': { statut: 201, corps: { id: 2 } },
    });
    afficher('/salle');
    const utilisateur = utilisateurDeTest();

    await utilisateur.click(await screen.findByRole('button', { name: 'Créer un rack' }));
    await utilisateur.type(screen.getByLabelText('Code du rack'), 'r2');

    expect(screen.getByText('R2-N1-E1 … R2-N4-E6, 24 emplacements')).toBeDefined();
    await utilisateur.click(screen.getByRole('button', { name: 'Créer le rack' }));
    expect(await screen.findByText('Rack R2 créé.')).toBeDefined();
    expect(appels.find((appel) => appel.route === 'POST /api/racks')?.corps).toEqual({
      code: 'r2',
      nbNiveaux: 4,
      emplacementsParNiveau: 6,
    });
    expect(await screen.findByRole('heading', { name: 'Rack R1' })).toBeDefined();
  });

  it('montre la grille d’un rack, niveau 1 en bas', async () => {
    const rack: RackDetail = {
      id: 1,
      code: 'R1',
      nbNiveaux: 2,
      emplacementsParNiveau: 2,
      emplacements: [
        { id: 11, code: 'R1-N1-E1', niveau: 1, numero: 1, boite: { id: 7, code: 'B-0042' } },
        { id: 12, code: 'R1-N1-E2', niveau: 1, numero: 2, boite: null },
        { id: 13, code: 'R1-N2-E1', niveau: 2, numero: 1, boite: null },
        { id: 14, code: 'R1-N2-E2', niveau: 2, numero: 2, boite: null },
      ],
    };
    simulerApi({
      'GET /api/auth/moi': { statut: 200, corps: ARCHIVISTE },
      'GET /api/racks/1': { statut: 200, corps: rack },
    });
    afficher('/salle/racks/1');

    const lignes = await screen.findAllByRole('row');
    expect(lignes.map((ligne) => within(ligne).getByRole('rowheader').textContent)).toEqual([
      'Niveau 2',
      'Niveau 1',
    ]);
    expect(within(lignes[1] ?? document.body).getByText('B-0042')).toBeDefined();
  });

  it('ne montre ni la salle ni les boîtes à un demandeur', async () => {
    simulerApi({ 'GET /api/auth/moi': { statut: 200, corps: AWA } });
    afficher('/salle');

    expect(await screen.findByRole('heading', { name: 'Bonjour, Awa Diallo' })).toBeDefined();
    expect(screen.queryByRole('link', { name: 'Salle' })).toBeNull();
    expect(screen.queryByRole('link', { name: 'Boîtes' })).toBeNull();
  });
});
