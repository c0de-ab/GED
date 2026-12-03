// Les menus se ferment au clavier et par un clic à côté ; le menu latéral s'ouvre sur mobile.
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { afficher } from './afficher';
import { AWA, simulerApi } from './fauxServeur';

async function ouvrirMenuUtilisateur() {
  simulerApi({ 'GET /api/auth/moi': { statut: 200, corps: AWA } });
  afficher('/');
  const utilisateur = userEvent.setup();
  await utilisateur.click(await screen.findByRole('button', { name: 'Awa Diallo' }));
  expect(screen.getByRole('button', { name: 'Se déconnecter' })).toBeDefined();
  return utilisateur;
}

describe('menu utilisateur', () => {
  it('se ferme avec la touche Échap', async () => {
    const utilisateur = await ouvrirMenuUtilisateur();

    await utilisateur.keyboard('{Escape}');

    expect(screen.queryByRole('button', { name: 'Se déconnecter' })).toBeNull();
  });

  it('se ferme par un clic à côté', async () => {
    const utilisateur = await ouvrirMenuUtilisateur();

    await utilisateur.click(screen.getByRole('heading', { name: 'Bonjour, Awa Diallo' }));

    expect(screen.queryByRole('button', { name: 'Se déconnecter' })).toBeNull();
  });
});

describe('menu latéral sur mobile', () => {
  it("s'ouvre avec le bouton de l'en-tête, puis se ferme avec Échap", async () => {
    simulerApi({ 'GET /api/auth/moi': { statut: 200, corps: AWA } });
    afficher('/');
    const utilisateur = userEvent.setup();
    const bouton = await screen.findByRole('button', { name: 'Ouvrir le menu' });

    await utilisateur.click(bouton);
    expect(bouton.getAttribute('aria-expanded')).toBe('true');
    await utilisateur.keyboard('{Escape}');

    expect(bouton.getAttribute('aria-expanded')).toBe('false');
  });
});
