// Les adresses de l'écran : chaque page a la sienne, ce qui permettra au QR code d'une boîte
// d'ouvrir directement sa page.
import { Navigate, Route, Routes } from 'react-router';
import { Accueil } from './pages/Accueil';
import { Connexion } from './pages/Connexion';
import { Inscription } from './pages/Inscription';
import { MotDePasse } from './pages/MotDePasse';
import { RouteProtegee } from './session/RouteProtegee';

export function Application() {
  return (
    <Routes>
      <Route path="/connexion" element={<Connexion />} />
      <Route path="/inscription" element={<Inscription />} />
      <Route element={<RouteProtegee />}>
        <Route path="/" element={<Accueil />} />
        <Route path="/mot-de-passe" element={<MotDePasse />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
