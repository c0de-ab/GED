// L'écran « Changer mon mot de passe » vérifie la confirmation et affiche les refus de l'API.
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { afficher } from './afficher';
import { AWA, simulerApi } from './fauxServeur';

async function changer(actuel: string, nouveau: string, confirmation: string) {
  const utilisateur = userEvent.setup();
  await utilisateur.type(await screen.findByLabelText('Mot de passe actuel'), actuel);
  await utilisateur.type(screen.getByLabelText('Nouveau mot de passe'), nouveau);
  await utilisateur.type(screen.getByLabelText('Confirmer le nouveau mot de passe'), confirmation);
  await utilisateur.click(screen.getByRole('button', { name: 'Enregistrer le mot de passe' }));
}

describe('changer mon mot de passe', () => {
  it("refuse une confirmation différente, sans rien envoyer à l'API", async () => {
    const appels = simulerApi({ 'GET /api/auth/moi': { statut: 200, corps: AWA } });
    afficher('/mot-de-passe');

    await changer('mot-de-passe-actuel', 'nouveau-mot-de-passe', 'autre-mot-de-passe');

    expect(screen.getByText('Les deux mots de passe ne correspondent pas.')).toBeDefined();
    expect(appels.map((appel) => appel.route)).not.toContain('POST /api/auth/mot-de-passe');
  });

  it('affiche sous le premier champ un mot de passe actuel incorrect', async () => {
    simulerApi({
      'GET /api/auth/moi': { statut: 200, corps: AWA },
      'POST /api/auth/mot-de-passe': {
        statut: 422,
        corps: {
          erreurs: [
            {
              code: '422',
              champ: 'motDePasseActuel',
              message: 'Le mot de passe actuel est incorrect.',
            },
          ],
        },
      },
    });
    afficher('/mot-de-passe');

    await changer('faux', 'nouveau-mot-de-passe', 'nouveau-mot-de-passe');

    expect(await screen.findByText('Le mot de passe actuel est incorrect.')).toHaveProperty(
      'id',
      'motDePasseActuel-erreur',
    );
  });

  it('confirme le changement et vide le formulaire', async () => {
    simulerApi({
      'GET /api/auth/moi': { statut: 200, corps: AWA },
      'POST /api/auth/mot-de-passe': { statut: 204 },
    });
    afficher('/mot-de-passe');

    await changer('mot-de-passe-actuel', 'nouveau-mot-de-passe', 'nouveau-mot-de-passe');

    expect(await screen.findByText('Mot de passe modifié.')).toBeDefined();
    expect(screen.getByLabelText('Mot de passe actuel')).toHaveProperty('value', '');
  });
});
