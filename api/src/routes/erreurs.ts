// Seul endroit qui produit le format d'erreur de l'API : { erreurs: [{ code, champ, message }] }.
import type { ErrorRequestHandler, RequestHandler } from 'express';

export interface ErreurApi {
  // Numéro de la règle (R1 à R10), ou code HTTP quand aucune règle n'est en cause.
  code: string;
  champ?: string;
  message: string;
}

export class ErreurHttp extends Error {
  constructor(
    readonly statut: number,
    readonly erreurs: ErreurApi[],
    options?: ErrorOptions,
  ) {
    super(erreurs.map((erreur) => erreur.message).join(' '), options);
  }
}

export const routeIntrouvable: RequestHandler = (_req, _res, next) => {
  next(new ErreurHttp(404, [{ code: '404', message: 'Ressource introuvable.' }]));
};

export const gererErreurs: ErrorRequestHandler = (erreur: unknown, _req, res, _next) => {
  const http = versErreurHttp(erreur);
  // Le détail technique reste dans le journal du serveur, jamais dans la réponse.
  if (http.statut >= 500) console.error(erreur);
  res.status(http.statut).json({ erreurs: http.erreurs });
};

function versErreurHttp(erreur: unknown): ErreurHttp {
  if (erreur instanceof ErreurHttp) return erreur;
  // Express signale ainsi un corps illisible : JSON mal formé, corps trop gros.
  if (estErreurClient(erreur)) {
    return new ErreurHttp(erreur.status, [
      { code: String(erreur.status), message: 'Requête illisible.' },
    ]);
  }
  return new ErreurHttp(500, [{ code: '500', message: 'Erreur interne du serveur.' }]);
}

function estErreurClient(erreur: unknown): erreur is { status: number } {
  if (typeof erreur !== 'object' || erreur === null || !('status' in erreur)) return false;
  const { status } = erreur;
  return typeof status === 'number' && status >= 400 && status < 500;
}
