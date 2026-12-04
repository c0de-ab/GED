// Garde des pages réservées aux personnes connectées : sans session, retour à la connexion,
// puis retour à la page demandée une fois connecté.
import { Navigate, Outlet, useLocation } from 'react-router';
import { Bandeau } from '../composants/Bandeau';
import { Chargement } from '../composants/Chargement';
import { MiseEnPage } from '../composants/MiseEnPage';
import { useSession } from './Session';

export function RouteProtegee() {
  const { utilisateur, inconnue, etat, relire } = useSession();
  const { pathname } = useLocation();

  if (inconnue) return <Chargement />;
  if (etat === 'erreur' && utilisateur === null) {
    return (
      <div className="mx-auto flex min-h-screen max-w-[460px] flex-col justify-center gap-md p-md">
        <Bandeau ton="erreur">Le serveur ne répond pas. Réessayez dans un instant.</Bandeau>
        <button type="button" onClick={relire} className="self-start text-label-lg text-primary">
          Réessayer
        </button>
      </div>
    );
  }
  if (utilisateur === null)
    return <Navigate to="/connexion" replace state={{ depuis: pathname }} />;
  return (
    <MiseEnPage utilisateur={utilisateur}>
      <Outlet />
    </MiseEnPage>
  );
}
