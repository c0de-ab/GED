// Remplace fetch par un faux serveur : chaque route répond ce que le test a prévu.
import type { UtilisateurConnecte } from '@ged/commun';
import { vi } from 'vitest';

export interface ReponsePrevue {
  statut: number;
  corps?: unknown;
}

// Les clés sont de la forme « POST /api/auth/connexion » ; une route non prévue répond 404.
// Une suite de réponses est servie dans l'ordre, la dernière ensuite à chaque appel.
export function simulerApi(routes: Record<string, ReponsePrevue | ReponsePrevue[]>) {
  const appels: { route: string; corps: unknown }[] = [];
  vi.stubGlobal('fetch', (chemin: string, options: RequestInit) => {
    const route = `${options.method ?? 'GET'} ${chemin}`;
    const corps = lireCorps(options.body);
    appels.push({ route, corps });
    const { statut, corps: reponse } = prochaineReponse(routes, route);
    return Promise.resolve(
      new Response(reponse === undefined ? null : JSON.stringify(reponse), { status: statut }),
    );
  });
  return appels;
}

// Un corps JSON est relu en objet ; un formulaire avec fichier, en objet de ses champs.
function lireCorps(corps: RequestInit['body']): unknown {
  if (typeof corps === 'string') return JSON.parse(corps);
  if (corps instanceof FormData) return Object.fromEntries(corps.entries());
  return undefined;
}

export const PERSONNE_NON_CONNECTEE: ReponsePrevue = {
  statut: 401,
  corps: { erreurs: [{ code: '401', message: 'Connexion requise.' }] },
};

// Typé par commun/ : si la réponse de l'API change, ces tests ne compilent plus.
export const AWA: UtilisateurConnecte = {
  id: 1,
  nom: 'Awa Diallo',
  email: 'awa@exemple.test',
  roles: ['DEMANDEUR'],
};

function prochaineReponse(
  routes: Record<string, ReponsePrevue | ReponsePrevue[]>,
  route: string,
): ReponsePrevue {
  const prevue = routes[route];
  if (prevue === undefined) return { statut: 404, corps: { erreurs: [] } };
  if (!Array.isArray(prevue)) return prevue;
  const [premiere, ...suivantes] = prevue;
  if (premiere === undefined) return { statut: 404, corps: { erreurs: [] } };
  if (suivantes.length > 0) routes[route] = suivantes;
  return premiere;
}
