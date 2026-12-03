// Point d'entrée de l'écran : routeur, session, puis les pages.
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import { Application } from './Application';
import { FournisseurSession } from './session/Session';
import './styles.css';

const racine = document.getElementById('racine');
if (racine === null) throw new Error('Élément #racine introuvable dans index.html.');

createRoot(racine).render(
  <StrictMode>
    <BrowserRouter>
      <FournisseurSession>
        <Application />
      </FournisseurSession>
    </BrowserRouter>
  </StrictMode>,
);
