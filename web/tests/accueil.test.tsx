// L'accueil de l'archiviste montre sa tâche du moment : décrire la salle, ou ranger ses boîtes.
import type { Page } from '@ged/commun';
import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { afficher } from './afficher';
import { simulerApi, type ReponsePrevue } from './fauxServeur';
import { ARCHIVISTE } from './salle.test';

// Seul le total compte : la page n'a aucun élément.
function page(total: number): ReponsePrevue {
  const corps: Page<never> = { elements: [], page: 1, limite: 1, total };
  return { statut: 200, corps };
}

function afficherAccueil(nbRacks: number, aRanger: number) {
  simulerApi({
    'GET /api/auth/moi': { statut: 200, corps: ARCHIVISTE },
    'GET /api/racks?page=1&limite=1': page(nbRacks),
    'GET /api/boites?page=1&aRanger=true&limite=1': page(aRanger),
  });
  afficher('/');
}

describe("accueil de l'archiviste", () => {
  it('invite à décrire la salle tant qu’aucun rack n’existe', async () => {
    afficherAccueil(0, 0);

    expect(await screen.findByText('Aucun rack pour l’instant.')).toBeDefined();
    expect(screen.getByRole('link', { name: 'Décrire la salle' })).toHaveProperty(
      'pathname',
      '/salle',
    );
  });

  it('annonce les boîtes à ranger', async () => {
    afficherAccueil(2, 3);

    expect(await screen.findByText('3 boîtes à ranger.')).toBeDefined();
    expect(screen.getByRole('link', { name: 'Voir les boîtes à ranger' })).toHaveProperty(
      'pathname',
      '/boites',
    );
  });

  it('dit quand tout est rangé', async () => {
    afficherAccueil(2, 0);

    expect(await screen.findByText('Toutes les boîtes sont rangées.')).toBeDefined();
  });
});
