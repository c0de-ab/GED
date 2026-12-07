// Les adresses de l'écran : chaque page a la sienne, ce qui permettra au QR code d'une boîte
// d'ouvrir directement sa page.
import { ROLES_LECTEURS_DOCUMENTS } from '@ged/commun/regles';
import { Navigate, Route, Routes } from 'react-router';
import { Accueil } from './pages/Accueil';
import { Boites } from './pages/Boites';
import { Comptes } from './pages/Comptes';
import { Connexion } from './pages/Connexion';
import { Document } from './pages/Document';
import { Inscription } from './pages/Inscription';
import { MotDePasse } from './pages/MotDePasse';
import { Rack } from './pages/Rack';
import { Recherche } from './pages/Recherche';
import { Salle } from './pages/Salle';
import { ReserveA } from './session/ReserveA';
import { RouteProtegee } from './session/RouteProtegee';

export function Application() {
  return (
    <Routes>
      <Route path="/connexion" element={<Connexion />} />
      <Route path="/inscription" element={<Inscription />} />
      <Route element={<RouteProtegee />}>
        <Route path="/" element={<Accueil />} />
        <Route path="/mot-de-passe" element={<MotDePasse />} />
        <Route element={<ReserveA roles={ROLES_LECTEURS_DOCUMENTS} />}>
          <Route path="/recherche" element={<Recherche />} />
          <Route path="/documents/:id" element={<Document />} />
        </Route>
        <Route element={<ReserveA roles={['ARCHIVISTE']} />}>
          <Route path="/salle" element={<Salle />} />
          <Route path="/salle/racks/:id" element={<Rack />} />
          <Route path="/boites" element={<Boites />} />
        </Route>
        <Route element={<ReserveA roles={['ADMIN']} />}>
          <Route path="/comptes" element={<Comptes />} />
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
