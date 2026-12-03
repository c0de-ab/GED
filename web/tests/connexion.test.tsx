// L'écran de connexion affiche chaque réponse de l'API au bon endroit.
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { afficher } from './afficher';
import { AWA, PERSONNE_NON_CONNECTEE, simulerApi } from './fauxServeur';

async function seConnecter(email = 'awa@exemple.test', motDePasse = 'un-mot-de-passe-long') {
  const utilisateur = userEvent.setup();
  await utilisateur.type(await screen.findByLabelText('Adresse e-mail professionnelle'), email);
  await utilisateur.type(screen.getByLabelText('Mot de passe'), motDePasse);
  await utilisateur.click(screen.getByRole('button', { name: 'Se connecter' }));
}

describe('connexion', () => {
  it('affiche un bandeau quand les identifiants sont faux', async () => {
    simulerApi({
      'GET /api/auth/moi': PERSONNE_NON_CONNECTEE,
      'POST /api/auth/connexion': {
        statut: 401,
        corps: { erreurs: [{ code: '401', message: 'E-mail ou mot de passe incorrect.' }] },
      },
    });
    afficher('/connexion');

    await seConnecter();

    expect(await screen.findByRole('alert')).toHaveProperty(
      'textContent',
      'E-mail ou mot de passe incorrect.',
    );
  });

  it("affiche l'erreur d'un champ sous ce champ", async () => {
    simulerApi({
      'GET /api/auth/moi': PERSONNE_NON_CONNECTEE,
      'POST /api/auth/connexion': {
        statut: 400,
        corps: {
          erreurs: [{ code: '400', champ: 'email', message: "L'e-mail n'est pas valide." }],
        },
      },
    });
    afficher('/connexion');

    await seConnecter('pas-un-email');

    const champ = screen.getByLabelText('Adresse e-mail professionnelle');
    expect(await screen.findByText("L'e-mail n'est pas valide.")).toHaveProperty(
      'id',
      champ.getAttribute('aria-describedby'),
    );
    expect(champ.getAttribute('aria-invalid')).toBe('true');
  });

  it('dit qu’un compte attend son activation, sans le présenter comme une erreur', async () => {
    const message = 'Votre compte attend son activation par un administrateur.';
    simulerApi({
      'GET /api/auth/moi': PERSONNE_NON_CONNECTEE,
      'POST /api/auth/connexion': { statut: 403, corps: { erreurs: [{ code: '403', message }] } },
    });
    afficher('/connexion');

    await seConnecter();

    expect(await screen.findByText(message)).toBeDefined();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it("mène à l'accueil après une connexion réussie", async () => {
    simulerApi({
      // Avant la connexion, personne ; la session relue ensuite trouve Awa.
      'GET /api/auth/moi': [PERSONNE_NON_CONNECTEE, { statut: 200, corps: AWA }],
      'POST /api/auth/connexion': { statut: 200, corps: AWA },
    });
    afficher('/connexion');

    await seConnecter();

    expect(await screen.findByRole('heading', { name: 'Bonjour, Awa Diallo' })).toBeDefined();
  });
});
