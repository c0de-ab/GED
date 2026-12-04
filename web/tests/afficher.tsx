// Affiche l'application à une adresse donnée, avec sa session, comme dans le navigateur ; et
// l'utilisateur qui s'en sert.
import { render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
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

// Un utilisateur qui tape sans pause entre les touches : par défaut, chaque touche attend son
// tour, et un long mot de passe peut dépasser le délai d'un test quand la machine est chargée.
export function utilisateurDeTest() {
  return userEvent.setup({ delay: null });
}
