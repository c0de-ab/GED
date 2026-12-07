// Pages réservées à certains rôles : les autres reviennent à l'accueil. L'API refuse de toute
// façon (403).
import type { Role } from '@ged/commun';
import { Navigate, Outlet } from 'react-router';
import { useUtilisateurConnecte } from './Session';

export function ReserveA({ roles }: { roles: readonly Role[] }) {
  const moi = useUtilisateurConnecte();
  return roles.some((role) => moi.roles.includes(role)) ? <Outlet /> : <Navigate to="/" replace />;
}
