// L'écran d'inscription coche la règle du mot de passe et confirme l'inscription.
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { afficher } from './afficher';
import { PERSONNE_NON_CONNECTEE, simulerApi } from './fauxServeur';

describe('inscription', () => {
  it('coche la règle des 12 caractères pendant la saisie', async () => {
    simulerApi({ 'GET /api/auth/moi': PERSONNE_NON_CONNECTEE });
    afficher('/inscription');
    const utilisateur = userEvent.setup();

    await utilisateur.type(await screen.findByLabelText('Mot de passe'), 'court');
    expect(screen.queryByText(/respecté/)).toBeNull();
    await utilisateur.type(screen.getByLabelText('Mot de passe'), '-assez-long');

    expect(screen.getByText(/respecté/)).toBeDefined();
  });

  it("confirme l'inscription et envoie les trois champs", async () => {
    const appels = simulerApi({
      'GET /api/auth/moi': PERSONNE_NON_CONNECTEE,
      'POST /api/auth/inscription': { statut: 201, corps: { message: 'Inscription enregistrée.' } },
    });
    afficher('/inscription');
    const utilisateur = userEvent.setup();

    await utilisateur.type(await screen.findByLabelText('Nom complet'), 'Fatou Sow');
    await utilisateur.type(
      screen.getByLabelText('Adresse e-mail professionnelle'),
      'fatou@exemple.test',
    );
    await utilisateur.type(screen.getByLabelText('Mot de passe'), 'un-mot-de-passe-long');
    await utilisateur.click(screen.getByRole('button', { name: 'Créer mon compte' }));

    expect(
      await screen.findByText(
        'Inscription enregistrée. Un administrateur doit activer votre compte.',
      ),
    ).toBeDefined();
    expect(appels.find((appel) => appel.route === 'POST /api/auth/inscription')?.corps).toEqual({
      nom: 'Fatou Sow',
      email: 'fatou@exemple.test',
      motDePasse: 'un-mot-de-passe-long',
    });
  });
});
