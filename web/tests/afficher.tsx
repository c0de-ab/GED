// Affiche l'application à une adresse donnée, avec sa session, comme dans le navigateur.
import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { Application } from '../src/Application';
import { FournisseurSession } from '../src/session/Session';

export function afficher(adresse: string) {
  return render(
    <MemoryRouter initialEntries={[adresse]}>
      <FournisseurSession>
        <Application />
      </FournisseurSession>
    </MemoryRouter>,
  );
}
