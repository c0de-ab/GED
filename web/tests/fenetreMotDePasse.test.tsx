// La copie du mot de passe provisoire réussit, ou dit comment faire quand elle est impossible.
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { FenetreMotDePasse } from '../src/pages/comptes/FenetreMotDePasse';

function afficherFenetre() {
  render(
    <FenetreMotDePasse nom="Moussa Traoré" motDePasse="Provisoire-1234567" fermer={vi.fn()} />,
  );
}

describe('FenetreMotDePasse', () => {
  it('copie le mot de passe dans le presse-papiers', async () => {
    const utilisateur = userEvent.setup();
    afficherFenetre();

    await utilisateur.click(screen.getByRole('button', { name: 'Copier' }));

    expect(await navigator.clipboard.readText()).toBe('Provisoire-1234567');
    expect(screen.getByRole('button', { name: 'Copié' })).toBeDefined();
  });

  it('invite à sélectionner le mot de passe quand la copie échoue', async () => {
    const utilisateur = userEvent.setup();
    vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValue(new Error('refusé'));
    afficherFenetre();

    await utilisateur.click(screen.getByRole('button', { name: 'Copier' }));

    expect(
      screen.getByText(
        'Copie automatique impossible ici : sélectionnez le mot de passe pour le copier.',
      ),
    ).toBeDefined();
  });
});
