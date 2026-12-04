// Pages réservées à un rôle : les autres reviennent à l'accueil. L'API refuse de toute façon (403).
import type { Role } from '@ged/commun';
import { Navigate, Outlet } from 'react-router';
import { useUtilisateurConnecte } from './Session';

export function ReserveA({ role }: { role: Role }) {
  const { roles } = useUtilisateurConnecte();
  return roles.includes(role) ? <Outlet /> : <Navigate to="/" replace />;
}
