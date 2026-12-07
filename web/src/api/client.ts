// Seul endroit qui appelle fetch : envoie la requête et transforme toute réponse d'erreur
// en ErreurAppel, au format unique de l'API.
import type { ErreurApi, ReponseErreurs } from '@ged/commun';

export class ErreurAppel extends Error {
  constructor(
    // 0 quand le serveur n'a pas répondu du tout.
    readonly statut: number,
    readonly erreurs: ErreurApi[],
  ) {
    super(erreurs.map((erreur) => erreur.message).join(' '));
  }
}

// Ces deux routes répondent 401 sans que la session ait été perdue : un mot de passe faux, ou
// personne de connecté au démarrage.
const ROUTES_SANS_SESSION = ['/api/auth/connexion', '/api/auth/moi'];

let quandSessionPerdue: () => void = () => undefined;

// La session demande ici à être prévenue d'un 401 en cours d'usage (session expirée, compte
// désactivé), pour renvoyer à la connexion.
export function surSessionPerdue(action: () => void): void {
  quandSessionPerdue = action;
}

const SERVEUR_MUET = 'Le serveur ne répond pas. Réessayez dans un instant.';
const ERREUR_INATTENDUE = 'Une erreur inattendue est survenue. Réessayez dans un instant.';

// Un formulaire avec fichier part tel quel : le navigateur écrit lui-même son en-tête
// Content-Type, avec la frontière qui sépare les champs.
function corpsDeRequete(corps: unknown): { headers: HeadersInit; body: BodyInit | null } {
  if (corps === undefined) return { headers: {}, body: null };
  if (corps instanceof FormData) return { headers: {}, body: corps };
  return { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corps) };
}

export async function envoyer(
  methode: 'GET' | 'POST' | 'PATCH',
  chemin: string,
  corps?: unknown,
): Promise<Response> {
  let reponse: Response;
  try {
    reponse = await fetch(chemin, { method: methode, ...corpsDeRequete(corps) });
  } catch {
    throw new ErreurAppel(0, [{ code: '0', message: SERVEUR_MUET }]);
  }
  if (reponse.status === 401 && !ROUTES_SANS_SESSION.includes(chemin)) quandSessionPerdue();
  if (!reponse.ok) throw new ErreurAppel(reponse.status, await lireErreurs(reponse));
  return reponse;
}

// Le type vient de commun/ : l'API et l'écran s'accordent sur la forme de la réponse.
export async function lireJson<T>(reponse: Response): Promise<T> {
  return (await reponse.json()) as T;
}

async function lireErreurs(reponse: Response): Promise<ErreurApi[]> {
  const corps: unknown = await reponse.json().catch(() => null);
  if (estReponseErreurs(corps)) return corps.erreurs;
  // Un relais (nginx, proxy) peut répondre sans le format de l'API, par exemple en 502.
  return [{ code: String(reponse.status), message: ERREUR_INATTENDUE }];
}

function estReponseErreurs(corps: unknown): corps is ReponseErreurs {
  return (
    typeof corps === 'object' &&
    corps !== null &&
    'erreurs' in corps &&
    Array.isArray(corps.erreurs)
  );
}
