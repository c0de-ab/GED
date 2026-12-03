// Les pages réservées renvoient à la connexion sans session ; la déconnexion y ramène aussi.
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { afficher } from './afficher';
import { AWA, PERSONNE_NON_CONNECTEE, simulerApi } from './fauxServeur';

describe('pages réservées', () => {
  it('renvoient à la connexion sans session', async () => {
    simulerApi({ 'GET /api/auth/moi': PERSONNE_NON_CONNECTEE });
    afficher('/mot-de-passe');

    expect(await screen.findByRole('heading', { name: 'Connexion' })).toBeDefined();
  });

  it('affichent la page avec une session, puis la connexion après la déconnexion', async () => {
    simulerApi({
      'GET /api/auth/moi': [{ statut: 200, corps: AWA }, PERSONNE_NON_CONNECTEE],
      'POST /api/auth/deconnexion': { statut: 204 },
    });
    afficher('/');
    const utilisateur = userEvent.setup();

    expect(await screen.findByText('Vos rôles : Demandeur.')).toBeDefined();
    await utilisateur.click(screen.getByRole('button', { name: 'Awa Diallo' }));
    await utilisateur.click(screen.getByRole('button', { name: 'Se déconnecter' }));

    expect(await screen.findByRole('heading', { name: 'Connexion' })).toBeDefined();
  });
});
