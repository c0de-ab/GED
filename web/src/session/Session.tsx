// L'utilisateur connecté, lu une fois au démarrage et partagé par toutes les pages.
import type { UtilisateurConnecte } from '@ged/commun';
import { createContext, use, useEffect, type ReactNode } from 'react';
import { lireUtilisateurConnecte } from '../api/auth';
import { surSessionPerdue } from '../api/client';
import { useChargement, type EtatChargement } from '../hooks/useChargement';

export interface Session {
  utilisateur: UtilisateurConnecte | null;
  // Vrai tant que le premier GET /api/auth/moi n'a pas répondu.
  inconnue: boolean;
  etat: EtatChargement;
  // Après une connexion ou une déconnexion, la session est relue par un GET, jamais devinée.
  relire: () => void;
}

const ContexteSession = createContext<Session | null>(null);

export function FournisseurSession({ children }: { children: ReactNode }) {
  const { etat, donnees, recharger } = useChargement(lireUtilisateurConnecte);
  // Un 401 en cours d'usage fait relire la session : sans utilisateur, la garde renvoie à la connexion.
  useEffect(() => {
    surSessionPerdue(recharger);
  }, [recharger]);
  const session: Session = {
    utilisateur: donnees ?? null,
    inconnue: donnees === undefined && etat === 'chargement',
    etat,
    relire: recharger,
  };
  return <ContexteSession value={session}>{children}</ContexteSession>;
}

// Sous RouteProtegee, une personne est forcément connectée.
export function useUtilisateurConnecte(): UtilisateurConnecte {
  const { utilisateur } = useSession();
  if (utilisateur === null)
    throw new Error('Aucune personne connectée : page hors de RouteProtegee.');
  return utilisateur;
}

export function useSession(): Session {
  const session = use(ContexteSession);
  if (session === null) throw new Error('useSession doit être appelé sous FournisseurSession.');
  return session;
}
