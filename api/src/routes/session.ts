// Session par cookie, rangée dans PostgreSQL, et lecture de l'utilisateur connecté.
import { promisify } from 'node:util';
import connectPgSimple from 'connect-pg-simple';
import type { Request, RequestHandler, Response } from 'express';
import session from 'express-session';
import type { Pool } from 'pg';
import type { Role, UtilisateurConnecte } from '@ged/commun';
import { lireCompteConnecte } from '../services/authentification.js';
import { ErreurHttp } from './erreurs.js';

// La session ne garde que l'identifiant : le compte est relu en base à chaque requête.
declare module 'express-session' {
  interface SessionData {
    utilisateurId: number;
  }
}

const NOM_COOKIE = 'ged.session';
const HUIT_HEURES = 8 * 60 * 60 * 1000;

export function middlewareSession(pool: Pool, secret: string): RequestHandler {
  const MagasinPg = connectPgSimple(session);
  return session({
    store: new MagasinPg({ pool, tableName: 'sessions' }),
    name: NOM_COOKIE,
    secret,
    resave: false,
    // Pas de session en base pour un visiteur qui ne s'est pas connecté.
    saveUninitialized: false,
    // Chaque requête repousse l'expiration : 8 heures d'inactivité, pas 8 heures en tout.
    rolling: true,
    cookie: {
      // Le JavaScript de la page ne lit pas le cookie, et un autre site ne peut pas l'envoyer.
      httpOnly: true,
      sameSite: 'strict',
      secure: 'auto',
      maxAge: HUIT_HEURES,
    },
  });
}

// Nouvel identifiant de session à la connexion : un identifiant connu d'avance ne sert à rien.
export async function ouvrirSession(req: Request, utilisateurId: number): Promise<void> {
  await promisify(req.session.regenerate.bind(req.session))();
  req.session.utilisateurId = utilisateurId;
}

export async function fermerSession(req: Request, res: Response): Promise<void> {
  await promisify(req.session.destroy.bind(req.session))();
  res.clearCookie(NOM_COOKIE);
}

export async function lireUtilisateurConnecte(
  pool: Pool,
  req: Request,
  res: Response,
): Promise<UtilisateurConnecte> {
  const id = req.session.utilisateurId;
  const utilisateur = id === undefined ? null : await lireCompteConnecte(pool, id);
  if (utilisateur === null) {
    // Compte désactivé depuis la connexion : sa session ne doit plus servir.
    if (id !== undefined) await fermerSession(req, res);
    throw new ErreurHttp(401, [{ code: '401', message: 'Connexion requise.' }]);
  }
  return utilisateur;
}

// Garde de rôle : vérifiée par le serveur à chaque requête, jamais seulement en cachant un bouton.
// Un des rôles donnés suffit.
export function exigerRole(utilisateur: UtilisateurConnecte, ...roles: Role[]): void {
  if (!roles.some((role) => utilisateur.roles.includes(role))) {
    throw new ErreurHttp(403, [
      { code: '403', message: 'Cette action est réservée à un autre rôle que le vôtre.' },
    ]);
  }
}
